import { useEffect, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  CheckCircle2,
  LogOut,
  PlusCircle,
  Radio,
  ShieldCheck,
  Tv,
  UserPlus,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { saveBroadcasterAccount } from '../services/channelSyncService';
import { BroadcasterProfile } from '../types/channel';

interface AccountModalProps {
  isOpen: boolean;
  user: User | null;
  profile: BroadcasterProfile | null;
  myChannelsCount: number;
  onClose: () => void;
  onProfileSaved: (profile: BroadcasterProfile) => void;
  onOpenCreateChannel?: () => void;
}

export function AccountModal({
  isOpen,
  user,
  profile,
  myChannelsCount,
  onClose,
  onProfileSaved,
  onOpenCreateChannel,
}: AccountModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [studioName, setStudioName] = useState('');
  const [bio, setBio] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (profile) {
      setDisplayName(profile.displayName);
      setStudioName(profile.studioName);
      setBio(profile.bio || '');
    } else if (user) {
      const baseName = user.displayName || user.email?.split('@')[0] || 'مذيع حر';
      setDisplayName(baseName);
      setStudioName(`شبكة ${baseName}`);
      setBio('');
    } else {
      setDisplayName('');
      setStudioName('');
      setBio('');
    }
  }, [isOpen, profile, user]);

  if (!isOpen) return null;

  const handleGoogleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedUser = cred.user;
      const finalName =
        displayName.trim() ||
        signedUser.displayName ||
        signedUser.email?.split('@')[0] ||
        'مذيع البث الحر';
      const finalStudio = studioName.trim() || `استوديو ${finalName}`;
      const saved = await saveBroadcasterAccount(signedUser, {
        displayName: finalName,
        studioName: finalStudio,
        bio: bio.trim() || undefined,
      });
      onProfileSaved(saved);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('تم إغلاق نافذة تسجيل الدخول قبل إتمام إنشاء الحساب.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('حظر المتصفح النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.');
      } else {
        setErrorMsg('تعذر إتمام إنشاء الحساب عبر Google. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!displayName.trim() || !studioName.trim()) {
      setErrorMsg('يرجى إدخال اسم المذيع واسم الاستوديو.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const saved = await saveBroadcasterAccount(user, {
        displayName: displayName.trim(),
        studioName: studioName.trim(),
        bio: bio.trim() || undefined,
      });
      onProfileSaved(saved);
    } catch {
      setErrorMsg('حدث خطأ أثناء حفظ بيانات الحساب. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg('');
    await signOut(auth);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إنشاء حساب المذيع والقنوات"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {user && profile ? 'حساب المذيع وإدارة القنوات' : 'إنشاء حساب المذيع'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {!user ? (
            <form onSubmit={handleGoogleSignUp} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>أنشئ حسابك لإطلاق قنوات البث الرقمي والإذاعات المباشرة</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  يتيح لك الحساب إنشاء قنوات تلفزيونية وإذاعات FM باسمك وهويتك، ونشرها مباشرةً في
                  واجهة القنوات والإذاعات المباشرة ليتمكن المشاهدون من متابعتها.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                    اسم المذيع أو صاحب القناة
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثال: أحمد المنصور"
                    maxLength={80}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                    اسم الشبكة أو الاستوديو
                  </label>
                  <input
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="مثال: شبكة الشرق الإعلامية"
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  وصف مختصر (اختياري)
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="نبذة قصيرة عن محتوى قنواتك وبرامجك المباشرة..."
                  maxLength={240}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-xs font-semibold text-red-600 dark:text-red-400">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-lg transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmitting ? 'جاري إنشاء الحساب...' : 'إنشاء حساب عبر Google'}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Active Account Summary */}
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'صورة الحساب'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-emerald-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                      {(profile?.displayName || user.displayName || 'م').slice(0, 1)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {profile ? 'حساب المذيع مفعّل' : 'استكمال تفعيل الحساب'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                      {user.email}
                    </div>
                  </div>
                </div>

                <div className="text-left shrink-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">قنواتك المنشورة</div>
                  <div className="text-sm font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                    {myChannelsCount}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                    اسم المذيع
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                    اسم الاستوديو / الشبكة
                  </label>
                  <input
                    type="text"
                    required
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  نبذة تعريفية
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={240}
                  placeholder="وصف مختصر عن القنوات والإذاعات الخاصة بك..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-xs font-semibold text-red-600 dark:text-red-400">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>تسجيل الخروج</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {profile && onOpenCreateChannel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateChannel();
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span className="inline-flex items-center gap-1">
                        <Tv className="w-3 h-3" />
                        <Radio className="w-3 h-3" />
                        <span>إنشاء قناة أو إذاعة</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-lg"
                  >
                    {isSubmitting ? 'جاري الحفظ...' : profile ? 'حفظ التعديلات' : 'تفعيل الحساب الآن'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
