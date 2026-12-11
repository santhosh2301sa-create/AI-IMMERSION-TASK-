import type { AppLanguage } from '../types/findiq.ts';

export const TRANSLATIONS: Record<
  AppLanguage,
  {
    brand: string;
    navCapabilities: string;
    navScoring: string;
    navDataset: string;
    navVerification: string;
    launchPlatform: string;
    heroHeadline: string;
    heroSubhead: string;
    openWorkspace: string;
    reportItemCta: string;
    disclaimerNote: string;
    sidebarDashboard: string;
    sidebarReportLost: string;
    sidebarReportFound: string;
    sidebarMatches: string;
    sidebarSearch: string;
    sidebarMap: string;
    sidebarVerification: string;
    sidebarAnalytics: string;
    sidebarAdmin: string;
    signInGoogle: string;
    signOut: string;
    notificationsTitle: string;
    noNotifications: string;
    markAllRead: string;
    totalReports: string;
    activeMatches: string;
    pendingVerification: string;
    recoveredItems: string;
    weightImage: string;
    weightText: string;
    weightLocation: string;
    weightDate: string;
    weightAttributes: string;
    similarityDisclaimer: string;
    verifyOwnership: string;
    submitReport: string;
    extractWithAI: string;
    checkDuplicates: string;
    shareQr: string;
    exportCsv: string;
    searchPlaceholder: string;
    uploadQueryImage: string;
    runAiSearch: string;
    sideBySideCompare: string;
    distanceLabel: string;
    explainWithAi: string;
    approveClaim: string;
    rejectClaim: string;
    markRecovered: string;
  }
> = {
  en: {
    brand: 'FindIQ',
    navCapabilities: 'Capabilities',
    navScoring: 'Scoring Model',
    navDataset: 'Dataset',
    navVerification: 'Verification',
    launchPlatform: 'Launch Workspace',
    heroHeadline: 'Multimodal AI matching for lost and found recovery.',
    heroSubhead:
      'FindIQ pairs visual embeddings, semantic NLP, geospatial proximity, and privacy-preserving ownership verification so lost valuables return to their rightful owners without exposing personal contact details.',
    openWorkspace: 'Open Smart Workspace',
    reportItemCta: 'Report an Item',
    disclaimerNote:
      'Similarity scores measure visual, textual, spatial, and temporal alignment—never proof of ownership. Manual verification is required before contact release.',
    sidebarDashboard: 'Smart Dashboard',
    sidebarReportLost: 'Report Lost Item',
    sidebarReportFound: 'Report Found Item',
    sidebarMatches: 'AI Matches',
    sidebarSearch: 'Smart Search',
    sidebarMap: 'Location Map',
    sidebarVerification: 'Verification & Claims',
    sidebarAnalytics: 'Recovery Analytics',
    sidebarAdmin: 'Admin Console',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    notificationsTitle: 'Notifications',
    noNotifications: 'No unread alerts right now.',
    markAllRead: 'Mark all read',
    totalReports: 'Total Reports',
    activeMatches: 'AI-Paired Matches',
    pendingVerification: 'Pending Verification',
    recoveredItems: 'Recovered Items',
    weightImage: 'Image Similarity (35%)',
    weightText: 'Text Similarity (30%)',
    weightLocation: 'Location Proximity (15%)',
    weightDate: 'Date Proximity (10%)',
    weightAttributes: 'Item Attributes (10%)',
    similarityDisclaimer:
      'Quantitative similarity measurement only—does not constitute proof of ownership. Manual ownership check is mandatory.',
    verifyOwnership: 'Verify Ownership',
    submitReport: 'Submit Report & Run AI Match',
    extractWithAI: 'Auto-Extract Attributes with AI',
    checkDuplicates: 'Check Duplicate Reports',
    shareQr: 'Share QR',
    exportCsv: 'Export CSV',
    searchPlaceholder: 'Describe an item in plain English or Tamil (e.g., "space gray laptop near Anna University")...',
    uploadQueryImage: 'Search by Photo',
    runAiSearch: 'Run Semantic Search',
    sideBySideCompare: 'Side-by-Side Visual & Score Breakdown',
    distanceLabel: 'Separation',
    explainWithAi: 'Generate Bilingual AI Explanation',
    approveClaim: 'Approve & Issue Recovery PIN',
    rejectClaim: 'Reject Claim',
    markRecovered: 'Confirm Handoff & Recover',
  },
  ta: {
    brand: 'FindIQ',
    navCapabilities: 'திறன்கள்',
    navScoring: 'மதிப்பீட்டு முறை',
    navDataset: 'தரவுத்தொகுப்பு',
    navVerification: 'உரிமை சரிபார்ப்பு',
    launchPlatform: 'பணித்தளத்தைத் திற',
    heroHeadline: 'தொலைந்த மற்றும் கண்டெடுக்கப்பட்ட பொருட்களுக்கான AI பொருத்த தளம்.',
    heroSubhead:
      'FindIQ காட்சிப் பொருத்தம், உரை பகுப்பாய்வு, புவியியல் தூரம் மற்றும் தனிநபர் தகவல் பாதுகாப்பான உரிமை சரிபார்ப்பை இணைத்து பொருட்களை உரிமையாளர்களிடம் ஒப்படைக்கிறது.',
    openWorkspace: 'திறன் பணித்தளத்தைத் திற',
    reportItemCta: 'பொருள் புகார் பதிவு செய்',
    disclaimerNote:
      'ஒற்றுமை மதிப்பெண்கள் காட்சி, உரை, இடம் மற்றும் தேதி ஒப்பீடுகள் மட்டுமே; உரிமைக்கான ஆதாரம் அல்ல. நேரடி சரிபார்ப்பு கட்டாயமானது.',
    sidebarDashboard: 'திறன் முகப்பு',
    sidebarReportLost: 'தொலைந்த பொருள் பதிவு',
    sidebarReportFound: 'கண்டெடுத்த பொருள் பதிவு',
    sidebarMatches: 'AI பொருத்தங்கள்',
    sidebarSearch: 'திறன் தேடல்',
    sidebarMap: 'இருப்பிட வரைபடம்',
    sidebarVerification: 'உரிமை சரிபார்ப்பு',
    sidebarAnalytics: 'மீட்பு பகுப்பாய்வு',
    sidebarAdmin: 'நிர்வாகப் பலகம்',
    signInGoogle: 'Google மூலம் உள்நுழைய',
    signOut: 'வெளியேறு',
    notificationsTitle: 'அறிவிப்புகள்',
    noNotifications: 'புதிய அறிவிப்புகள் இல்லை.',
    markAllRead: 'அனைத்தையும் படித்ததாகக் குறி',
    totalReports: 'மொத்த புகார்கள்',
    activeMatches: 'AI பொருத்தங்கள்',
    pendingVerification: 'சரிபார்ப்பில் உள்ளவை',
    recoveredItems: 'மீட்கப்பட்ட பொருட்கள்',
    weightImage: 'பட ஒற்றுமை (35%)',
    weightText: 'உரை ஒற்றுமை (30%)',
    weightLocation: 'இட அருகாமை (15%)',
    weightDate: 'தேதி அருகாமை (10%)',
    weightAttributes: 'பொருள் பண்புகள் (10%)',
    similarityDisclaimer:
      'இது ஒற்றுமை அளவீடு மட்டுமே; உரிமைக்கான ஆதாரம் அல்ல. கைமாற்றத்திற்கு முன் உரிமை சரிபார்ப்பு கட்டாயம்.',
    verifyOwnership: 'உரிமையைச் சரிபார்',
    submitReport: 'பதிவு செய்து AI பொருத்தம் தேடு',
    extractWithAI: 'AI மூலம் பண்புகளைப் பிரித்தெடு',
    checkDuplicates: 'நகல் புகார்களைச் சரிபார்',
    shareQr: 'QR பகிர்',
    exportCsv: 'CSV பதிவிறக்கு',
    searchPlaceholder: 'பொருளை தமிழ் அல்லது ஆங்கிலத்தில் விவரிக்கவும் (எ.கா. "கிண்டி மடிக்கணினி")...',
    uploadQueryImage: 'புகைப்படம் மூலம் தேடு',
    runAiSearch: 'AI தேடல் இயக்கு',
    sideBySideCompare: 'பட ஒப்பீடு மற்றும் மதிப்பெண் விவரம்',
    distanceLabel: 'தூரம்',
    explainWithAi: 'இருமொழி AI விளக்கம் உருவாக்கு',
    approveClaim: 'அனுமதி & மீட்பு PIN வழங்கவும்',
    rejectClaim: 'நிராகரி',
    markRecovered: 'ஒப்படைப்பை உறுதிப்படுத்து',
  },
};
