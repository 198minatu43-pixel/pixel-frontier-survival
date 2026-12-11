import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Users,
  Globe,
  Lock,
  RefreshCw,
  ArrowRight,
  Plus,
  AlertCircle,
  LogIn,
  LogOut,
  Loader2,
} from 'lucide-react';
import { useFirebaseAuth } from '../contexts/FirebaseContext';
import { soundEngine } from '../game/audio';
import { fetchPublicFirestoreRooms, normalizeRoomCode } from '../game/firebaseMultiplayer';
import { PublicRoomInfo } from '../game/types';
import { GameMode } from '../game/voxel/types3d';

interface MultiplayerModalProps {
  settings: { playerName: string };
  initialRoomCode?: string;
  onHostWorld: (isPublic: boolean, mode: GameMode) => Promise<void>;
  onJoinWorld: (code: string) => Promise<void>;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  settings,
  initialRoomCode = '',
  onHostWorld,
  onJoinWorld,
  onClose,
}) => {
  const { user, authReady, signingIn, authError, signInWithGoogle, signOutGoogle, clearAuthError } =
    useFirebaseAuth();

  const [joinCode, setJoinCode] = useState(normalizeRoomCode(initialRoomCode));
  const [isPublic, setIsPublic] = useState(true);
  const [hostMode, setHostMode] = useState<GameMode>('survival');
  const [rooms, setRooms] = useState<PublicRoomInfo[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [submitting, setSubmitting] = useState<'host' | 'join' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchRooms = useCallback(async () => {
    if (!user || !user.emailVerified) {
      setRooms([]);
      return;
    }
    setLoadingRooms(true);
    try {
      const list = await fetchPublicFirestoreRooms();
      setRooms(list);
    } catch {
      // ignore transient room list errors
    } finally {
      setLoadingRooms(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && user.emailVerified) {
      void fetchRooms();
    } else {
      setRooms([]);
    }
  }, [user, fetchRooms]);

  const handleHost = async () => {
    setErrorMsg(null);
    setSubmitting('host');
    try {
      await onHostWorld(isPublic, hostMode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create online world.');
    } finally {
      setSubmitting(null);
    }
  };

  const handleJoinCode = async (rawCode: string) => {
    const clean = normalizeRoomCode(rawCode);
    if (clean.length !== 6) {
      setErrorMsg('Enter the exact 6-character Room Code shared by your friend.');
      return;
    }
    setErrorMsg(null);
    setSubmitting('join');
    try {
      await onJoinWorld(clean);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to join: Room not found or unavailable.'
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playUiClick();
    void handleJoinCode(joinCode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#161f27] border-2 border-[#38bdf8]/60 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#11181f]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#38bdf8]" />
            <div>
              <h2 className="font-pixel text-lg text-[#fef3c7]">
                Online Multiplayer Worlds
              </h2>
              <p className="text-xs text-slate-400">
                Hero: <span className="text-[#4ade80] font-semibold">{settings.playerName}</span>
                {user ? (
                  <span className="text-slate-400"> · {user.email || user.displayName}</span>
                ) : null}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Close Multiplayer"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!authReady ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-[#38bdf8]" />
              <span>Checking Google account session...</span>
            </div>
          ) : !user ? (
            <div className="p-6 bg-[#10171d] border border-[#38bdf8]/40 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#0369a1]/40 border border-[#38bdf8]/60 flex items-center justify-center">
                <LogIn className="w-6 h-6 text-[#7dd3fc]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-pixel text-base text-[#fef3c7]">
                  Google Sign-In Required for Multiplayer
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  Sign in with your Google account to create shared 3D open worlds, claim side-by-side village plots, and join friends with a Room Code.
                </p>
              </div>

              {authError && (
                <div className="flex items-center justify-center gap-2 px-3 py-2 bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  clearAuthError();
                  void signInWithGoogle();
                }}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-semibold text-sm shadow-lg cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4 text-[#0284c7]" />
                )}
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#10171d] border border-emerald-500/30 text-xs">
                <div className="text-slate-200">
                  Signed in as{' '}
                  <span className="font-semibold text-[#4ade80]">
                    {user.displayName || user.email}
                  </span>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    void signOutGoogle();
                  }}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-rose-300 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Switch / Sign Out
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2.5 px-4 py-3 bg-rose-950/80 border border-rose-500/70 text-xs sm:text-sm text-rose-100">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Host New Online World */}
              <div className="p-4 bg-[#10171d] border border-[#4ade80]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-pixel text-sm text-[#fef3c7]">
                      Host Shared 3D Open World
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Generates a unique 6-character Room Code. Friends get side-by-side houses!
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-[#0b1015] p-1 border border-white/10">
                      {(['survival', 'creative'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => {
                            soundEngine.playUiToggle();
                            setHostMode(m);
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                            hostMode === m ? 'bg-[#0369a1] text-white' : 'text-slate-400'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 bg-[#0b1015] p-1 border border-white/10">
                      <button
                        onClick={() => {
                          soundEngine.playUiToggle();
                          setIsPublic(true);
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          isPublic ? 'bg-[#2d6a4f] text-white' : 'text-slate-400'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Public
                      </button>
                      <button
                        onClick={() => {
                          soundEngine.playUiToggle();
                          setIsPublic(false);
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          !isPublic ? 'bg-[#334155] text-white' : 'text-slate-400'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Friends Only
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    void handleHost();
                  }}
                  disabled={submitting !== null}
                  className="flex items-center justify-center gap-2 w-full py-3 bg-[#2d6a4f] hover:bg-[#388060] disabled:opacity-50 border border-[#52b788] font-pixel text-sm text-white cursor-pointer"
                >
                  {submitting === 'host' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {submitting === 'host'
                      ? 'Creating Unique World...'
                      : 'Create & Enter Online World'}
                  </span>
                </button>
              </div>

              {/* Join by Strict Room Code */}
              <form
                onSubmit={handleJoinSubmit}
                className="p-4 bg-[#10171d] border border-white/15 space-y-2.5"
              >
                <label className="block font-pixel text-sm text-[#fef3c7]">
                  Join Friend by Room Code
                </label>
                <p className="text-xs text-slate-400">
                  Requires an active Room Code created by a host. Invalid codes are rejected.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setJoinCode(normalizeRoomCode(e.target.value));
                    }}
                    placeholder="6-letter code (e.g. K7M2PX)"
                    className="flex-1 px-3.5 py-2.5 bg-[#090d12] border border-white/20 focus:border-[#38bdf8] outline-none font-mono-num text-sm tracking-widest uppercase text-white"
                  />
                  <button
                    type="submit"
                    disabled={joinCode.length !== 6 || submitting !== null}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0284c7] hover:bg-[#0ea5e9] disabled:opacity-40 border border-[#7dd3fc] text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    {submitting === 'join' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    <span>{submitting === 'join' ? 'Joining...' : 'Join World'}</span>
                  </button>
                </div>
              </form>

              {/* Public Open Worlds Directory */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Open Public Worlds
                  </h3>
                  <button
                    onClick={() => void fetchRooms()}
                    className="inline-flex items-center gap-1 text-xs text-[#38bdf8] hover:text-white cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>

                {rooms.length === 0 ? (
                  <div className="p-4 bg-[#10171d] border border-white/10 text-xs text-slate-400 text-center">
                    No public worlds active right now — host one above and share your Room Code!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {rooms.map((r) => (
                      <div
                        key={r.code}
                        className="flex items-center justify-between gap-3 p-3 bg-[#10171d] border border-white/10"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {r.hostName}&apos;s Village
                          </div>
                          <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                            Code: {r.code} · {r.playerCount} Online · Day {r.day} · {r.difficulty}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            soundEngine.playUiClick();
                            void handleJoinCode(r.code);
                          }}
                          disabled={submitting !== null}
                          className="px-4 py-2 bg-[#0284c7] hover:bg-[#0ea5e9] disabled:opacity-40 border border-[#7dd3fc] text-xs font-semibold text-white cursor-pointer"
                        >
                          Join
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
