import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  CheckCircle,
  Megaphone,
  Settings,
  Shield,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  adminCreateAd,
  adminListAds,
  adminListAllUsers,
  adminListReports,
  adminResolveReport,
  adminSaveAppSettings,
  adminToggleAdStatus,
  adminUpdateUserModeration,
  deletePost,
  getGlobalAppSettings,
  updateMarketplaceProductStatus,
} from '../services/vybeData';
import type {
  Advertisement,
  Community,
  MarketplaceProduct,
  Post,
  ReportItem,
  UserPublic,
} from '../types/vybe';
import { UserAvatar } from './MediaImage';

interface AdminDashboardProps {
  posts: Post[];
  communities: Community[];
  products: MarketplaceProduct[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  posts,
  communities,
  products,
}) => {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'overview' | 'users' | 'reports' | 'content' | 'ads' | 'settings'>(
    'overview'
  );
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [allowRegistrations, setAllowRegistrations] = useState(true);
  const [monetizationEnabled, setMonetizationEnabled] = useState(true);

  const [sponsorName, setSponsorName] = useState('');
  const [adTitle, setAdTitle] = useState('');
  const [adBody, setAdBody] = useState('');
  const [adCta, setAdCta] = useState('Explore');
  const [adUrl, setAdUrl] = useState('https://example.com');
  const [adBudget, setAdBudget] = useState('500');
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setError('');
    try {
      const [uList, rList, aList, appCfg] = await Promise.all([
        adminListAllUsers(),
        adminListReports(),
        adminListAds(),
        getGlobalAppSettings(),
      ]);
      setUsers(uList);
      setReports(rList);
      setAds(aList);
      if (appCfg) {
        setMaintenanceMode(appCfg.maintenanceMode);
        setAllowRegistrations(appCfg.allowRegistrations);
        setMonetizationEnabled(appCfg.monetizationEnabled);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errorGeneric'));
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-8 text-center">
        <Shield className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
          Administrator privileges required. Access is enforced by Firestore security rules.
        </p>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(userSearch.toLowerCase())
  );

  const pendingReports = reports.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t('adminTitle')}
          </h1>
          <p className="text-xs text-slate-500">
            Role-verified administration console · {firebaseUser?.email || profile?.username}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAdminData}
          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium min-h-[40px]"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['overview', t('adminOverview')],
            ['users', `${t('adminUsers')} (${users.length})`],
            ['reports', `${t('adminReports')} (${pendingReports.length})`],
            ['content', t('adminContent')],
            ['ads', t('adminAds')],
            ['settings', t('adminSettings')],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[40px] ${
              tab === k
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t('adminUsers'), value: users.length },
            { label: t('posts'), value: posts.length },
            { label: t('adminReports'), value: pendingReports.length },
            { label: t('navMarketplace'), value: products.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-5"
            >
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <input
            type="search"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Filter users by name or handle..."
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] text-sm"
          />
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] divide-y divide-slate-100 dark:divide-slate-800">
            {filteredUsers.map((u) => (
              <div key={u.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar src={u.photoURL} name={u.displayName} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {u.displayName} {u.isVerified ? '· Verified' : ''} {u.isSuspended ? '· Suspended' : ''}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      @{u.username} · {u.followersCount} {t('followers')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateUserModeration(u.uid, { isVerified: !u.isVerified });
                      await loadAdminData();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    <BadgeCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>{u.isVerified ? 'Unverify' : t('verifyUser')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateUserModeration(u.uid, { isSuspended: !u.isSuspended });
                      await loadAdminData();
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium ${
                      u.isSuspended
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{u.isSuspended ? t('unsuspendUser') : t('suspendUser')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] divide-y divide-slate-100 dark:divide-slate-800">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No reports in queue.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-amber-600 uppercase">
                    {r.targetType} · {r.status}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    {r.reason}
                  </p>
                  {r.details && <p className="text-xs text-slate-500 mt-0.5">{r.details}</p>}
                  <p className="text-[11px] font-mono text-slate-400 mt-1">Target: {r.targetId}</p>
                </div>
                <div className="flex items-center gap-2">
                  {r.targetType === 'post' && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (profile) {
                          await deletePost(r.targetId, '', profile.uid).catch(() => {});
                          await adminResolveReport(r.id, 'resolved', profile.uid);
                          await loadAdminData();
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('removeContent')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (profile) {
                        await adminResolveReport(r.id, 'resolved', profile.uid);
                        await loadAdminData();
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('resolveReport')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (profile) {
                        await adminResolveReport(r.id, 'dismissed', profile.uid);
                        await loadAdminData();
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>{t('dismissReport')}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'content' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-4 space-y-3">
            <h2 className="font-display text-sm font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-violet-600" />
              <span>
                {t('navCommunities')} ({communities.length})
              </span>
            </h2>
            {communities.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span className="font-medium text-slate-900 dark:text-white">{c.name}</span>
                <span className="text-slate-500 tabular-nums">{c.membersCount} members</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-4 space-y-3">
            <h2 className="font-display text-sm font-bold">
              {t('navMarketplace')} ({products.length})
            </h2>
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span className="font-medium text-slate-900 dark:text-white truncate">{p.title}</span>
                <button
                  type="button"
                  onClick={() => updateMarketplaceProductStatus(p.id, 'removed')}
                  className="text-rose-600 hover:underline shrink-0"
                >
                  {t('removeContent')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'ads' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminCreateAd({
                sponsorName,
                title: adTitle,
                body: adBody,
                ctaLabel: adCta,
                targetUrl: adUrl,
                budget: Number(adBudget) || 0,
              });
              setSponsorName('');
              setAdTitle('');
              setAdBody('');
              await loadAdminData();
            }}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-bold flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-violet-600" />
              <span>{t('createAd')}</span>
            </h2>
            <input
              type="text"
              required
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              placeholder="Sponsor Name"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <input
              type="text"
              required
              value={adTitle}
              onChange={(e) => setAdTitle(e.target.value)}
              placeholder="Campaign Headline"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <textarea
              rows={2}
              required
              value={adBody}
              onChange={(e) => setAdBody(e.target.value)}
              placeholder="Campaign Copy"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={adCta}
                onChange={(e) => setAdCta(e.target.value)}
                placeholder="CTA Label"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
              <input
                type="number"
                value={adBudget}
                onChange={(e) => setAdBudget(e.target.value)}
                placeholder="Budget USD"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            </div>
            <input
              type="url"
              value={adUrl}
              onChange={(e) => setAdUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-violet-600 text-white text-xs font-semibold min-h-[40px]"
            >
              {t('createAd')}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">Active & Paused Campaigns</h2>
            {ads.map((ad) => (
              <div key={ad.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{ad.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {ad.sponsorName} · {ad.status} · ${ad.budget || 0}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminToggleAdStatus(ad.id, ad.status === 'active' ? 'paused' : 'active');
                    await loadAdminData();
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  {ad.status === 'active' ? 'Pause' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-5 space-y-4 max-w-lg">
          <h2 className="font-display text-sm font-bold flex items-center gap-2">
            <Settings className="w-4 h-4 text-violet-600" />
            <span>{t('adminSettings')}</span>
          </h2>
          <label className="flex items-center justify-between text-sm">
            <span>{t('maintenanceMode')}</span>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={() => setMaintenanceMode((v) => !v)}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>{t('allowRegistrations')}</span>
            <input
              type="checkbox"
              checked={allowRegistrations}
              onChange={() => setAllowRegistrations((v) => !v)}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>{t('monetizationEnabled')}</span>
            <input
              type="checkbox"
              checked={monetizationEnabled}
              onChange={() => setMonetizationEnabled((v) => !v)}
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              if (!profile) return;
              await adminSaveAppSettings(
                {
                  maintenanceMode,
                  allowRegistrations,
                  monetizationEnabled,
                  featuredHashtags: ['vybe', 'design', 'music', 'creators'],
                },
                profile.uid
              );
            }}
            className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-semibold min-h-[40px]"
          >
            {t('save')}
          </button>
        </div>
      )}
    </div>
  );
};
