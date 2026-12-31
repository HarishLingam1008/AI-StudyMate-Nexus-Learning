import {
  Flag,
  LogIn,
  LogOut,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import {
  checkOwnGroupMembership,
  createStudyGroup,
  joinStudyGroup,
  leaveStudyGroup,
  loadGroupMembers,
  loadGroupMessages,
  loadStudyGroups,
  postGroupMessage,
  submitContentReport,
} from '../../lib/extendedStore';
import type { GroupMessage, StudyGroup } from '../../types/app';
import { EmptyStateIllustration } from '../companion/EmptyStateIllustration';

const MSG_KINDS: Array<{ id: GroupMessage['kind']; label: string }> = [
  { id: 'discussion', label: 'Discussion' },
  { id: 'note', label: 'Shared Note' },
  { id: 'resource', label: 'Resource Link' },
  { id: 'quiz_challenge', label: 'Quiz Challenge' },
];

export const SocialView: React.FC = () => {
  const { user, profile, openAuthModal, recordLearningActivity, showToast } = useApp();

  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [members, setMembers] = useState<Array<{ uid: string; displayName: string; role: string }>>([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  // Create group form
  const [showCreate, setShowCreate] = useState(false);
  const [grpName, setGrpName] = useState('');
  const [grpSubject, setGrpSubject] = useState('');
  const [grpDesc, setGrpDesc] = useState('');

  // Post message form
  const [msgKind, setMsgKind] = useState<GroupMessage['kind']>('discussion');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgUrl, setMsgUrl] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setGroups([]);
      setActiveGroupId(null);
      setMembers([]);
      setMessages([]);
      setLoadingGroups(false);
      return;
    }
    setLoadingGroups(true);
    loadStudyGroups()
      .then((list) => {
        setGroups(list);
        if (list.length > 0) setActiveGroupId((prev) => prev || list[0].id);
      })
      .catch(() => {
        setError('Unable to load study groups right now.');
      })
      .finally(() => setLoadingGroups(false));
  }, [user]);

  const activeGroup = groups.find((g) => g.id === activeGroupId) || null;
  const isMember = Boolean(user && members.some((m) => m.uid === user.uid));

  useEffect(() => {
    let cancelled = false;
    if (!user || !activeGroupId) {
      setMembers([]);
      setMessages([]);
      return;
    }
    checkOwnGroupMembership(activeGroupId, user.uid)
      .then(async (memberConfirmed) => {
        if (cancelled) return;
        if (!memberConfirmed) {
          setMembers([]);
          setMessages([]);
          return;
        }
        const [mem, msgs] = await Promise.all([
          loadGroupMembers(activeGroupId),
          loadGroupMessages(activeGroupId).catch(() => []),
        ]);
        if (cancelled) return;
        setMembers(mem);
        setMessages(msgs);
      })
      .catch(() => {
        if (cancelled) return;
        setMembers([]);
        setMessages([]);
        setError('Unable to load group details right now. Please try again.');
      });
    return () => {
      cancelled = true;
    };
  }, [activeGroupId, user]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      openAuthModal('Sign in to create or join study groups.');
      return;
    }
    if (grpName.trim().length < 2 || !grpSubject.trim()) {
      setError('Enter a group name (at least 2 characters) and a subject.');
      return;
    }
    setError(null);
    try {
      const displayName = (profile.displayName || user.displayName || 'Learner').trim();
      const created = await createStudyGroup(user.uid, displayName, {
        name: grpName.trim(),
        subject: grpSubject.trim(),
        description: grpDesc.trim(),
      });
      setGroups((prev) => [created, ...prev]);
      setActiveGroupId(created.id);
      setMembers([{ uid: user.uid, displayName, role: 'owner' }]);
      setMessages([]);
      setGrpName('');
      setGrpSubject('');
      setGrpDesc('');
      setShowCreate(false);
      await recordLearningActivity({
        type: 'social',
        title: `Created group: ${created.name}`,
        detail: created.subject,
        xpEarned: 15,
      });
      showToast('Study group created!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create group.');
    }
  };

  const handleJoin = async () => {
    if (!user || !profile || !activeGroup) {
      openAuthModal('Sign in to join this study group.');
      return;
    }
    setError(null);
    try {
      const displayName = (profile.displayName || user.displayName || 'Learner').trim();
      await joinStudyGroup(activeGroup.id, user.uid, displayName);
      const [mem, msgs] = await Promise.all([
        loadGroupMembers(activeGroup.id).catch(() => [{ uid: user.uid, displayName, role: 'member' }]),
        loadGroupMessages(activeGroup.id).catch(() => []),
      ]);
      setMembers(mem);
      setMessages(msgs);
      showToast(`Joined ${activeGroup.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join group.');
    }
  };

  const handleLeave = async () => {
    if (!user || !activeGroup) return;
    setError(null);
    try {
      await leaveStudyGroup(activeGroup.id, user.uid);
      setMembers((prev) => prev.filter((m) => m.uid !== user.uid));
      setMessages([]);
      showToast(`Left ${activeGroup.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not leave group.');
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !activeGroup || !msgBody.trim()) return;
    setPosting(true);
    setError(null);
    try {
      const displayName = (profile.displayName || user.displayName || 'Learner').trim();
      const posted = await postGroupMessage(activeGroup.id, user.uid, displayName, {
        kind: msgKind,
        title: msgTitle.trim(),
        body: msgBody.trim(),
        resourceUrl: msgUrl.trim() || undefined,
      });
      setMessages((prev) => [...prev, posted]);
      setMsgTitle('');
      setMsgBody('');
      setMsgUrl('');
      await recordLearningActivity({
        type: 'social',
        title: `Shared ${msgKind.replace('_', ' ')} in ${activeGroup.name}`,
        detail: posted.title || posted.body.slice(0, 60),
        xpEarned: 5,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post message.');
    } finally {
      setPosting(false);
    }
  };

  const handleReport = async (messageId: string) => {
    if (!user || !activeGroup) return;
    setError(null);
    try {
      await submitContentReport(user.uid, activeGroup.id, messageId, 'Flagged by member for review');
      showToast('Content reported for review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    }
  };

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Collaborative Learning"
        title="Study Groups"
        subtitle="Collaborate optionally with peers in membership-gated groups—share notes, resources, discussions, and quiz challenges."
        image="community"
        accent="emerald"
        icon={Users}
        stageScene="social"
        actions={
          <button
            onClick={() => (user ? setShowCreate((v) => !v) : openAuthModal('Sign in to create a study group.'))}
            className="btn-banner-light inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            New Study Group
          </button>
        }
      />

      {showCreate && (
        <form
          onSubmit={(e) => void handleCreateGroup(e)}
          className="grid grid-cols-1 gap-3 surface-3d-static rounded-2xl p-5 sm:grid-cols-2 "
        >
          <input
            type="text"
            placeholder="Group name (e.g., Semester 4 DBMS Prep)"
            value={grpName}
            onChange={(e) => setGrpName(e.target.value)}
            className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2 text-sm text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
          />
          <input
            type="text"
            placeholder="Subject"
            value={grpSubject}
            onChange={(e) => setGrpSubject(e.target.value)}
            className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2 text-sm text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
          />
          <input
            type="text"
            placeholder="Short description (optional)"
            value={grpDesc}
            onChange={(e) => setGrpDesc(e.target.value)}
            className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2 text-sm text-[#11241B] sm:col-span-2 dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
          />
          <div className="flex items-center justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl btn-3d-primary px-4 py-2 text-xs font-semibold  "
            >
              Create Group
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_1fr]">
        {/* Group List */}
        <aside className="surface-3d-static rounded-2xl p-4 space-y-2 ">
          <p className="text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
            Available Groups ({groups.length})
          </p>
          {loadingGroups ? (
            <div className="space-y-2">
              <div className="h-12 skeleton-shimmer rounded-xl" />
              <div className="h-12 skeleton-shimmer rounded-xl" />
            </div>
          ) : groups.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#566E63] dark:text-[#71887D]">
              No study groups yet. Create the first one to invite classmates!
            </p>
          ) : (
            <div className="space-y-1.5">
              {groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setActiveGroupId(g.id)}
                  className={`w-full rounded-xl p-3 text-left transition-all ${
                    activeGroupId === g.id
                      ? 'nav-item-3d-active'
                      : 'hover:bg-[#0F5132]/[0.06] text-[#2D4439] dark:text-[#B9CFC3] dark:hover:bg-[#1E362B]/50'
                  }`}
                >
                  <p className="truncate text-sm font-semibold">{g.name}</p>
                  <p className={`truncate text-[11px] ${activeGroupId === g.id ? 'text-white/80' : 'text-[#566E63] dark:text-[#93ABA0]'}`}>
                    {g.subject} · by {g.ownerName}
                  </p>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Active Group Room */}
        <section className="surface-3d-static rounded-2xl p-5 sm:p-6 ">
          {!activeGroup ? (
            <div className="py-14 text-center">
              <EmptyStateIllustration
                variant="groups"
                companionNote="Study better together! Create or join a group to share notes, links, and quiz challenges."
              />
              <p className="mt-4 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
                Select or create a study group
              </p>
              <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
                Posts are private to group members and support content reporting.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0F5132]/10 pb-4 dark:border-[#78C8A0]/12">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
                    {activeGroup.name}
                  </h2>
                  <p className="text-xs text-[#566E63] dark:text-[#71887D]">
                    {activeGroup.subject} · {isMember ? `${members.length} member(s)` : 'Members-only roster'}
                  </p>
                  {activeGroup.description && (
                    <p className="mt-1.5 text-sm text-[#465E52] dark:text-[#9AB0A5]">{activeGroup.description}</p>
                  )}
                </div>
                {isMember ? (
                  activeGroup.ownerId !== user?.uid && (
                    <button
                      onClick={() => void handleLeave()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F5132]/14 px-3 py-1.5 text-xs font-semibold text-[#2D4439] dark:border-[#78C8A0]/18 dark:text-[#DCE6E0]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave
                    </button>
                  )
                ) : (
                  <button
                    onClick={() => void handleJoin()}
                    className="inline-flex items-center gap-1.5 rounded-xl btn-3d-primary px-4 py-2 text-xs font-semibold  "
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Join Group
                  </button>
                )}
              </div>

              {!isMember ? (
                <div className="rounded-xl bg-[#F3EFE6] px-4 py-10 text-center dark:bg-[#0E1A14]">
                  <p className="text-sm font-medium text-[#2D4439] dark:text-[#DCE6E0]">
                    Join this group to view and post discussions, notes, and quiz challenges.
                  </p>
                </div>
              ) : (
                <>
                  <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                    {messages.length === 0 ? (
                      <p className="py-8 text-center text-xs text-[#566E63] dark:text-[#71887D]">
                        No posts yet. Start the discussion or share a study note!
                      </p>
                    ) : (
                      messages.map((m) => (
                        <div key={m.id} className="rounded-xl border border-[#0F5132]/10 bg-[#F3EFE6] p-3.5 dark:border-[#78C8A0]/12 dark:bg-[#0E1A14]">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#566E63] dark:text-[#71887D]">
                            <span>
                              <strong className="text-[#1F362B] dark:text-[#DCE6E0]">{m.authorName}</strong> · {m.kind.replace('_', ' ')}
                            </span>
                            {user && m.authorId !== user.uid && (
                              <button
                                onClick={() => void handleReport(m.id)}
                                className="inline-flex items-center gap-1 text-[#71887D] hover:text-amber-600"
                                title="Report inappropriate content"
                              >
                                <Flag className="h-3 w-3" /> Report
                              </button>
                            )}
                          </div>
                          {m.title && <p className="mt-1 text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">{m.title}</p>}
                          <p className="mt-1 whitespace-pre-wrap text-sm text-[#2D4439] dark:text-[#DCE6E0]">{m.body}</p>
                          {m.resourceUrl && (
                            <a
                              href={m.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1.5 inline-block text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
                            >
                              Open Resource ↗
                            </a>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={(e) => void handlePost(e)} className="space-y-2.5 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
                    <div className="flex flex-wrap gap-1.5">
                      {MSG_KINDS.map((k) => (
                        <button
                          type="button"
                          key={k.id}
                          onClick={() => setMsgKind(k.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            msgKind === k.id ? 'bg-[#0F5132] text-white' : 'bg-[#ECE7DA] text-[#465E52] dark:bg-[#182B22] dark:text-[#9AB0A5]'
                          }`}
                        >
                          {k.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Optional title"
                      value={msgTitle}
                      onChange={(e) => setMsgTitle(e.target.value)}
                      className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
                    />
                    {msgKind === 'resource' && (
                      <input
                        type="url"
                        placeholder="HTTPS resource URL"
                        value={msgUrl}
                        onChange={(e) => setMsgUrl(e.target.value)}
                        className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
                      />
                    )}
                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        placeholder="Share a note, question, or quiz challenge…"
                        value={msgBody}
                        onChange={(e) => setMsgBody(e.target.value)}
                        className="flex-1 resize-none rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
                      />
                      <button
                        type="submit"
                        disabled={posting || !msgBody.trim()}
                        className="inline-flex h-[46px] items-center gap-1.5 rounded-xl btn-3d-primary px-4 text-xs font-semibold   disabled:opacity-40"
                      >
                        <Send className="h-4 w-4" />
                        Post
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
