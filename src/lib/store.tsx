import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logOutUser,
  OperationType,
  signInWithGoogle,
} from './firebase.ts';
import type {
  AppLanguage,
  ItemPrivateDetails,
  ItemReport,
  MatchRecord,
  NotificationItem,
  OwnershipClaim,
} from '../types/findiq.ts';
import { TRANSLATIONS } from './i18n.ts';

export type ActiveTab =
  | 'dashboard'
  | 'report-lost'
  | 'report-found'
  | 'matches'
  | 'search'
  | 'map'
  | 'verification'
  | 'analytics'
  | 'admin';

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'member' | 'admin';
  preferredLang: AppLanguage;
}

interface FindIQContextValue {
  user: FirebaseUser | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (typeof TRANSLATIONS)['en'];
  items: ItemReport[];
  matches: MatchRecord[];
  claims: OwnershipClaim[];
  notifications: NotificationItem[];
  loadingData: boolean;
  aiEngineConfigured: boolean;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedMatchId: string | null;
  setSelectedMatchId: (id: string | null) => void;
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  showWorkspace: boolean;
  setShowWorkspace: (show: boolean) => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  submitNewReport: (
    item: Omit<ItemReport, 'id' | 'reporterUid' | 'reporterAlias' | 'visibility' | 'isDemo' | 'status'>,
    privateDetails: Omit<ItemPrivateDetails, 'itemId' | 'reporterUid'>,
  ) => Promise<{ createdItem: ItemReport; newMatches: MatchRecord[] }>;
  runMatchExplanation: (match: MatchRecord) => Promise<void>;
  submitOwnershipClaim: (payload: {
    match: MatchRecord;
    verificationAnswer: string;
    proofDescription: string;
  }) => Promise<OwnershipClaim>;
  updateClaimDecision: (
    claimId: string,
    decision: 'approved' | 'rejected' | 'recovered',
    reviewerNotes: string,
  ) => Promise<void>;
  updateItemStatusAdmin: (itemId: string, status: ItemReport['status']) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  dismissMatch: (matchId: string) => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const FindIQContext = createContext<FindIQContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = 'santhosh2301sa@gmail.com';

const INITIAL_DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-demo-1',
    recipientUid: 'demo',
    title: 'High-Similarity Match Suggested (95%)',
    message:
      'Space Gray MacBook Pro 14" reported at Anna University Library aligns with a campus security find (0.21 km away).',
    type: 'match',
    relatedItemId: 'demo-lost-01',
    relatedMatchId: 'match-demo-01',
    isRead: false,
    createdAt: '2026-12-08T14:20:00Z',
  },
  {
    id: 'notif-demo-2',
    recipientUid: 'demo',
    title: 'Verification Pending Review',
    message:
      'Cognac Leather Wallet claim at Guindy Metro Concourse is awaiting secret-pocket confirmation.',
    type: 'verification',
    relatedItemId: 'demo-lost-02',
    relatedMatchId: 'match-demo-02',
    isRead: false,
    createdAt: '2026-12-07T18:05:00Z',
  },
  {
    id: 'notif-demo-3',
    recipientUid: 'demo',
    title: 'Successful Recovery Confirmed',
    message:
      'Brushed Titanium Garmin Smartwatch returned to owner at IIT Madras Sports Complex.',
    type: 'recovery',
    relatedItemId: 'demo-lost-04',
    relatedMatchId: 'match-demo-04',
    isRead: true,
    createdAt: '2026-12-05T11:30:00Z',
  },
];

const INITIAL_DEMO_CLAIMS: OwnershipClaim[] = [
  {
    id: 'claim-demo-02',
    matchId: 'match-demo-02',
    lostItemId: 'demo-lost-02',
    foundItemId: 'demo-found-02',
    claimantUid: 'demo_user_priya',
    responderUid: 'demo_metro_office',
    claimantAlias: 'Priya S.',
    verificationAnswer: 'Priya Subramanian on Chennai Metro card, SBI Visa ending 4812.',
    proofDescription: 'Can present original bank statement and matching Aadhaar photo ID at Guindy Metro.',
    status: 'pending',
    reviewerNotes: 'Awaiting station master counter confirmation.',
    recoveryPin: '',
    createdAt: '2026-12-07T17:45:00Z',
  },
  {
    id: 'claim-demo-09',
    matchId: 'match-demo-09',
    lostItemId: 'demo-lost-09',
    foundItemId: 'demo-found-09',
    claimantUid: 'demo_user_meera',
    responderUid: 'demo_besant_outpost',
    claimantAlias: 'Meera J.',
    verificationAnswer: 'Last 3 photos: sunset catamaran, golden retriever, lighthouse wide shot.',
    proofDescription: 'Have original Fujifilm purchase invoice and box serial number.',
    status: 'pending',
    reviewerNotes: 'SD card thumbnail review scheduled.',
    recoveryPin: '',
    createdAt: '2026-12-05T19:10:00Z',
  },
  {
    id: 'claim-demo-04',
    matchId: 'match-demo-04',
    lostItemId: 'demo-lost-04',
    foundItemId: 'demo-found-04',
    claimantUid: 'demo_user_kiran',
    responderUid: 'demo_iit_sports',
    claimantAlias: 'Kiran M.',
    verificationAnswer: 'Engraved initials KR on rear HR ring; watch face unlocks with PIN 2408.',
    proofDescription: 'Paired live with Garmin Connect app on claimant phone.',
    status: 'recovered',
    reviewerNotes: 'Verified engraving & live Bluetooth pairing.',
    recoveryPin: 'FIQ-7492',
    createdAt: '2026-12-04T19:00:00Z',
  },
  {
    id: 'claim-demo-07',
    matchId: 'match-demo-07',
    lostItemId: 'demo-lost-07',
    foundItemId: 'demo-found-07',
    claimantUid: 'demo_user_ananya',
    responderUid: 'demo_airport_cisf',
    claimantAlias: 'Ananya B.',
    verificationAnswer: 'Ananya Balasubramanian · Flight 6E-412 · Passport ends Z914.',
    proofDescription: 'Verified biometric passport match at CISF T1 desk.',
    status: 'recovered',
    reviewerNotes: 'Handed over at CISF Lost Property Counter.',
    recoveryPin: 'FIQ-3185',
    createdAt: '2026-12-03T16:40:00Z',
  },
];

export function FindIQProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [lang, setLangState] = useState<AppLanguage>('en');
  const [demoItems, setDemoItems] = useState<ItemReport[]>([]);
  const [firestoreItems, setFirestoreItems] = useState<ItemReport[]>([]);
  const [demoMatches, setDemoMatches] = useState<MatchRecord[]>([]);
  const [firestoreMatches, setFirestoreMatches] = useState<MatchRecord[]>([]);
  const [demoClaims, setDemoClaims] = useState<OwnershipClaim[]>(INITIAL_DEMO_CLAIMS);
  const [firestoreClaims, setFirestoreClaims] = useState<OwnershipClaim[]>([]);
  const [demoNotifications, setDemoNotifications] = useState<NotificationItem[]>(INITIAL_DEMO_NOTIFICATIONS);
  const [firestoreNotifications, setFirestoreNotifications] = useState<NotificationItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [aiEngineConfigured, setAiEngineConfigured] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showWorkspace, setShowWorkspace] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return Boolean(params.get('item'));
    }
    return false;
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const itemId = params.get('item');
    if (itemId) {
      setSelectedItemId(itemId);
      setActiveTab('matches');
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4200);
  };

  // Load 30 realistic synthetic baseline items & initial computed matches from Express backend
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/dataset');
        if (res.ok) {
          const data = (await res.json()) as {
            items: ItemReport[];
            matches: MatchRecord[];
            aiEngineConfigured: boolean;
          };
          if (mounted) {
            setDemoItems(data.items || []);
            setDemoMatches(data.matches || []);
            setAiEngineConfigured(Boolean(data.aiEngineConfigured));
          }
        }
      } catch (err) {
        console.error('Failed to load initial dataset:', err);
      } finally {
        if (mounted) setLoadingData(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Auth state listener & user profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setFirestoreClaims([]);
        setFirestoreNotifications([]);
        setAuthReady(true);
        return;
      }

      const isBootstrapAdmin =
        fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && fbUser.emailVerified;

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        let role: 'member' | 'admin' = isBootstrapAdmin ? 'admin' : 'member';
        let preferredLang: AppLanguage = lang;

        if (!snap.exists()) {
          const newProfile = {
            uid: fbUser.uid,
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'FindIQ User',
            email: fbUser.email || 'user@findiq.app',
            role,
            preferredLang: lang,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
        } else {
          const existingData = snap.data();
          role = existingData.role === 'admin' || isBootstrapAdmin ? 'admin' : 'member';
          if (existingData.preferredLang === 'ta' || existingData.preferredLang === 'en') {
            preferredLang = existingData.preferredLang;
            setLangState(preferredLang);
          }
        }

        // Check admins collection too
        if (!isBootstrapAdmin) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
            if (adminSnap.exists()) role = 'admin';
          } catch {
            // Non-admin read is expected to fail silently if absent
          }
        }

        setUserProfile({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'FindIQ User',
          email: fbUser.email || '',
          role,
          preferredLang,
        });
      } catch (err) {
        console.error('User profile sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Public Firestore items & matches (one-time bounded load + live listener when signed in)
  useEffect(() => {
    const itemsQuery = query(collection(db, 'items'), where('visibility', '==', 'public'), limit(60));
    const matchesQuery = query(collection(db, 'matches'), where('visibility', '==', 'public'), limit(60));

    if (!authReady) return;

    if (!user) {
      // One-time read for public user-submitted items if any
      getDocs(itemsQuery)
        .then((snap) => {
          setFirestoreItems(snap.docs.map((d) => d.data() as ItemReport));
        })
        .catch(() => {});
      getDocs(matchesQuery)
        .then((snap) => {
          setFirestoreMatches(snap.docs.map((d) => d.data() as MatchRecord));
        })
        .catch(() => {});
      return;
    }

    const unsubItems = onSnapshot(
      itemsQuery,
      (snap) => {
        setFirestoreItems(snap.docs.map((d) => d.data() as ItemReport));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'items');
      },
    );

    const unsubMatches = onSnapshot(
      matchesQuery,
      (snap) => {
        setFirestoreMatches(snap.docs.map((d) => d.data() as MatchRecord));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'matches');
      },
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', user.uid),
      limit(30),
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            ...data,
            createdAt:
              typeof data.createdAt === 'string'
                ? data.createdAt
                : data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          } as NotificationItem;
        });
        setFirestoreNotifications(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      },
    );

    const isAdminUser =
      userProfile?.role === 'admin' ||
      (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified);

    const claimsQuery = isAdminUser
      ? query(collection(db, 'claims'), limit(50))
      : query(collection(db, 'claims'), where('claimantUid', '==', user.uid), limit(30));

    const unsubClaims = onSnapshot(
      claimsQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as OwnershipClaim);
        setFirestoreClaims(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'claims');
      },
    );

    return () => {
      unsubItems();
      unsubMatches();
      unsubNotifs();
      unsubClaims();
    };
  }, [authReady, user, userProfile?.role]);

  const setLang = (nextLang: AppLanguage) => {
    setLangState(nextLang);
    if (user && userProfile) {
      updateDoc(doc(db, 'users', user.uid), {
        preferredLang: nextLang,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  // Merge Firestore items/matches on top of 30 synthetic baseline items (deduped by id)
  const items = useMemo(() => {
    const map = new Map<string, ItemReport>();
    for (const item of demoItems) map.set(item.id, item);
    for (const item of firestoreItems) map.set(item.id, item);
    return Array.from(map.values());
  }, [demoItems, firestoreItems]);

  const matches = useMemo(() => {
    const map = new Map<string, MatchRecord>();
    for (const m of demoMatches) map.set(m.id, m);
    for (const m of firestoreMatches) map.set(m.id, m);
    return Array.from(map.values()).sort((a, b) => b.overallScore - a.overallScore);
  }, [demoMatches, firestoreMatches]);

  const claims = useMemo(() => {
    const map = new Map<string, OwnershipClaim>();
    for (const c of demoClaims) map.set(c.id, c);
    for (const c of firestoreClaims) map.set(c.id, c);
    return Array.from(map.values());
  }, [demoClaims, firestoreClaims]);

  const notifications = useMemo(() => {
    return [...firestoreNotifications, ...demoNotifications].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }, [firestoreNotifications, demoNotifications]);

  const isAdmin =
    userProfile?.role === 'admin' ||
    Boolean(user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user?.emailVerified);

  const loginWithGoogle = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in successfully with Google.');
    } catch (err) {
      console.error('Login error:', err);
      showToast('Sign-in was cancelled or blocked.');
    }
  };

  const logout = async () => {
    await logOutUser();
    showToast('Signed out.');
  };

  const submitNewReport: FindIQContextValue['submitNewReport'] = async (itemInput, privateDetails) => {
    const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const reporterUid = user?.uid || 'demo_guest_session';
    const reporterAlias = userProfile?.displayName || 'Community Reporter';

    const createdItem: ItemReport = {
      ...itemInput,
      id,
      status: 'open',
      reporterUid,
      reporterAlias,
      visibility: 'public',
      isDemo: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Persist to Firestore when signed in
    if (user) {
      try {
        const batch = writeBatch(db);
        const itemRef = doc(db, 'items', id);
        batch.set(itemRef, {
          id: createdItem.id,
          type: createdItem.type,
          title: createdItem.title,
          category: createdItem.category,
          brand: createdItem.brand,
          color: createdItem.color,
          material: createdItem.material,
          description: createdItem.description,
          locationName: createdItem.locationName,
          latitude: createdItem.latitude,
          longitude: createdItem.longitude,
          dateOccurred: createdItem.dateOccurred,
          status: 'open',
          imageUrl: createdItem.imageUrl,
          attributes: createdItem.attributes,
          verificationQuestion: createdItem.verificationQuestion,
          reporterUid: user.uid,
          reporterAlias,
          visibility: 'public',
          isDemo: false,
          duplicateWarningId: createdItem.duplicateWarningId || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const privateRef = doc(db, 'items', id, 'private', 'contact');
        batch.set(privateRef, {
          itemId: id,
          reporterUid: user.uid,
          contactEmail: privateDetails.contactEmail,
          contactPhone: privateDetails.contactPhone || '',
          secretAnswer: privateDetails.secretAnswer,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `items/${id}`);
      }
    } else {
      setDemoItems((prev) => [createdItem, ...prev]);
    }

    // Call real server-side AI matching engine
    let newMatches: MatchRecord[] = [];
    try {
      const res = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetItem: createdItem,
          catalog: items,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { matches: MatchRecord[] };
        newMatches = data.matches || [];
      }
    } catch (err) {
      console.error('AI matching call error:', err);
    }

    if (newMatches.length > 0) {
      const topMatch = newMatches[0];
      if (user) {
        for (const m of newMatches.slice(0, 3)) {
          try {
            await setDoc(doc(db, 'matches', m.id), {
              ...m,
              isDemo: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            console.warn('Match save warning:', err);
          }
        }
        try {
          const notifId = `notif_${Date.now()}`;
          await setDoc(doc(db, 'notifications', notifId), {
            id: notifId,
            recipientUid: user.uid,
            title: `AI Match Found (${topMatch.overallScore}% Similarity)`,
            message: `Your report "${createdItem.title}" aligned with an existing ${
              createdItem.type === 'lost' ? 'Found' : 'Lost'
            } report (${topMatch.distanceKm} km away).`,
            type: 'match',
            relatedItemId: createdItem.id,
            relatedMatchId: topMatch.id,
            isRead: false,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Notification save warning:', err);
        }
      } else {
        setDemoMatches((prev) => [...newMatches, ...prev]);
        setDemoNotifications((prev) => [
          {
            id: `notif_${Date.now()}`,
            recipientUid: 'demo',
            title: `AI Match Found (${topMatch.overallScore}% Similarity)`,
            message: `Your report "${createdItem.title}" aligned with an existing ${
              createdItem.type === 'lost' ? 'Found' : 'Lost'
            } report (${topMatch.distanceKm} km away).`,
            type: 'match',
            relatedItemId: createdItem.id,
            relatedMatchId: topMatch.id,
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setSelectedMatchId(topMatch.id);
    }

    return { createdItem, newMatches };
  };

  const runMatchExplanation = async (match: MatchRecord) => {
    const lostItem = items.find((i) => i.id === match.lostItemId);
    const foundItem = items.find((i) => i.id === match.foundItemId);
    if (!lostItem || !foundItem) return;

    const res = await fetch('/api/ai/explain-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lostItem, foundItem, match }),
    });
    if (!res.ok) {
      throw new Error('Failed to generate bilingual AI explanation');
    }
    const updated = (await res.json()) as {
      explanationEn: string;
      explanationTa: string;
      engineUsed: string;
    };

    setDemoMatches((prev) =>
      prev.map((m) => (m.id === match.id ? { ...m, ...updated } : m)),
    );
    setFirestoreMatches((prev) =>
      prev.map((m) => (m.id === match.id ? { ...m, ...updated } : m)),
    );
    showToast('Bilingual English & Tamil AI explanation refreshed.');
  };

  const submitOwnershipClaim: FindIQContextValue['submitOwnershipClaim'] = async ({
    match,
    verificationAnswer,
    proofDescription,
  }) => {
    const claimId = `claim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const claim: OwnershipClaim = {
      id: claimId,
      matchId: match.id,
      lostItemId: match.lostItemId,
      foundItemId: match.foundItemId,
      claimantUid: user?.uid || 'demo_guest_session',
      responderUid: match.foundOwnerUid,
      claimantAlias: userProfile?.displayName || 'Claimant User',
      verificationAnswer,
      proofDescription,
      status: 'pending',
      reviewerNotes: 'Submitted for manual ownership review.',
      recoveryPin: '',
      createdAt: new Date().toISOString(),
    };

    if (user) {
      try {
        await setDoc(doc(db, 'claims', claimId), {
          ...claim,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const notifId = `notif_claim_${Date.now()}`;
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          recipientUid: user.uid,
          title: 'Ownership Verification Submitted',
          message: `Verification response recorded for match ${match.id}. Manual review is in progress.`,
          type: 'verification',
          relatedItemId: match.lostItemId,
          relatedMatchId: match.id,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `claims/${claimId}`);
      }
    } else {
      setDemoClaims((prev) => [claim, ...prev]);
      setDemoNotifications((prev) => [
        {
          id: `notif_claim_${Date.now()}`,
          recipientUid: 'demo',
          title: 'Ownership Verification Submitted',
          message: `Verification response recorded for match ${match.id}.`,
          type: 'verification',
          relatedItemId: match.lostItemId,
          relatedMatchId: match.id,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    setDemoMatches((prev) =>
      prev.map((m) => (m.id === match.id ? { ...m, status: 'verifying' } : m)),
    );
    setDemoItems((prev) =>
      prev.map((it) =>
        it.id === match.lostItemId || it.id === match.foundItemId ? { ...it, status: 'verifying' } : it,
      ),
    );
    showToast('Ownership verification claim submitted.');
    return claim;
  };

  const updateClaimDecision: FindIQContextValue['updateClaimDecision'] = async (
    claimId,
    decision,
    reviewerNotes,
  ) => {
    const existingClaim = claims.find((c) => c.id === claimId);
    if (!existingClaim) return;

    const recoveryPin =
      decision === 'approved' && !existingClaim.recoveryPin
        ? `FIQ-${Math.floor(1000 + Math.random() * 9000)}`
        : existingClaim.recoveryPin || 'FIQ-8840';

    if (user && firestoreClaims.some((c) => c.id === claimId)) {
      try {
        await updateDoc(doc(db, 'claims', claimId), {
          status: decision,
          reviewerNotes,
          recoveryPin,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `claims/${claimId}`);
      }
    }

    setDemoClaims((prev) =>
      prev.map((c) =>
        c.id === claimId ? { ...c, status: decision, reviewerNotes, recoveryPin } : c,
      ),
    );

    if (decision === 'recovered') {
      setDemoMatches((prev) =>
        prev.map((m) => (m.id === existingClaim.matchId ? { ...m, status: 'recovered' } : m)),
      );
      setDemoItems((prev) =>
        prev.map((it) =>
          it.id === existingClaim.lostItemId || it.id === existingClaim.foundItemId
            ? { ...it, status: 'recovered' }
            : it,
        ),
      );
      setDemoNotifications((prev) => [
        {
          id: `notif_rec_${Date.now()}`,
          recipientUid: user?.uid || 'demo',
          title: 'Item Successfully Recovered',
          message: `Handoff confirmed with recovery PIN ${recoveryPin}. Case closed.`,
          type: 'recovery',
          relatedItemId: existingClaim.lostItemId,
          relatedMatchId: existingClaim.matchId,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`Recovery confirmed (PIN ${recoveryPin}).`);
    } else if (decision === 'approved') {
      showToast(`Claim approved! Issued secure handoff PIN ${recoveryPin}.`);
    } else {
      showToast('Claim rejected.');
    }
  };

  const updateItemStatusAdmin = async (itemId: string, status: ItemReport['status']) => {
    if (user && firestoreItems.some((i) => i.id === itemId)) {
      try {
        await updateDoc(doc(db, 'items', itemId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `items/${itemId}`);
      }
    }
    setDemoItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, status } : it)));
    showToast(`Item ${itemId} updated to ${status}.`);
  };

  const markNotificationRead = async (notificationId: string) => {
    if (user && firestoreNotifications.some((n) => n.id === notificationId)) {
      try {
        await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
      }
    }
    setDemoNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
    );
  };

  const markAllNotificationsRead = async () => {
    for (const n of notifications.filter((x) => !x.isRead)) {
      await markNotificationRead(n.id);
    }
  };

  const dismissMatch = async (matchId: string) => {
    setDemoMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, status: 'dismissed' } : m)),
    );
    showToast('Match dismissed.');
  };

  const t = TRANSLATIONS[lang];

  return (
    <FindIQContext.Provider
      value={{
        user,
        authReady,
        userProfile,
        isAdmin,
        lang,
        setLang,
        t,
        items,
        matches,
        claims,
        notifications,
        loadingData,
        aiEngineConfigured,
        activeTab,
        setActiveTab,
        selectedMatchId,
        setSelectedMatchId,
        selectedItemId,
        setSelectedItemId,
        showWorkspace,
        setShowWorkspace,
        loginWithGoogle,
        logout,
        submitNewReport,
        runMatchExplanation,
        submitOwnershipClaim,
        updateClaimDecision,
        updateItemStatusAdmin,
        markNotificationRead,
        markAllNotificationsRead,
        dismissMatch,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </FindIQContext.Provider>
  );
}

export function useFindIQ() {
  const ctx = useContext(FindIQContext);
  if (!ctx) throw new Error('useFindIQ must be used inside FindIQProvider');
  return ctx;
}
