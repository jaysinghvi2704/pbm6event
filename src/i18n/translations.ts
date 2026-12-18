export type AppLanguage = 'en' | 'hi';

export interface TranslationDictionary {
  brandName: string;
  langEnglish: string;
  langHindi: string;
  navEvents: string;
  navEligibility: string;
  navFindReceipt: string;
  navAdminConsole: string;
  navPublicWebsite: string;
  navOpenMenu: string;
  navCloseMenu: string;
  freeEntryTag: string;

  // Hero
  heroDates: string;
  heroLocationShort: string;
  heroJoyfulTagline: string;
  heroTitle: string;
  heroDescriptionBeforeVenue: string;
  heroDescriptionAfterVenue: string;
  heroPrimaryCta: string;
  heroExploreEventsCta: string;
  heroSecondaryCta: string;
  heroStatDatesLabel: string;
  heroStatDatesValue: string;
  heroStatCategoriesLabel: string;
  heroStatEventsSuffix: string;
  heroStatVenueLabel: string;
  heroStatVenueValue: string;
  heroImageAlt: string;

  // Connection & Status Banners
  apiFailedTitle: string;
  dbPendingTitle: string;
  dbAwaitingTablesTitle: string;
  dbErrorTitle: string;
  apiFailedDefaultMsg: string;
  dbPendingDefaultMsg: string;
  missingTablesPrefix: string;
  dbQueryErrorDefault: string;
  retryConnection: string;
  openAdminSetup: string;
  unableToLoadEvents: string;
  dbCredsRequired: string;
  noEventsPublished: string;
  dbCredsInstructions: string;
  noEventsDatabase: string;
  organisingCommitteeLogin: string;
  regConfirmedBanner: string;
  regConfirmedBannerHint: string;

  // Step 01 - Explore Mela Events
  step01Label: string;
  step01Title: string;
  quickViewAction: string;
  ageCriteriaNotConfigured: string;

  // Step 02 - Automatic Eligibility Check & Results
  step02Label: string;
  step02Title: string;
  step02DescriptionBeforeBrand: string;
  step02DescriptionAfterBrand: string;
  childDobLabel: string;
  clearDob: string;
  dobDayLabel: string;
  dobMonthLabel: string;
  dobYearLabel: string;
  dobSelectDay: string;
  dobSelectMonth: string;
  dobSelectYear: string;
  dobSearchYearPlaceholder: string;
  dobNoYearFound: string;
  dobValidPrompt: string;
  calculatedAgeLabel: string;
  eligibleForPrefix: string;
  eligibleStarPrefix: string;
  eligibleStarSuffix: string;
  noEligibleEventForDob: string;
  eligibilityResultHeading: string;
  noEventAvailableForDob: string;
  noEventAvailableForDobHint: string;
  dateLabel: string;
  timeLabel: string;
  venueLabel: string;
  onwardsSuffix: string;
  reportingLabel: string;
  startsLabel: string;
  toBeAnnounced: string;
  registrationClosed: string;
  viewDetailsAndRegister: string;
  viewEventDetails: string;

  // Quick View Modal
  quickViewCloseAria: string;
  quickViewEventDate: string;
  quickViewReportingTime: string;
  quickViewCompetitionStartTime: string;
  quickViewStartTime: string;
  quickViewVenue: string;
  quickViewAgeGroupHeading: string;
  quickViewDobPrefix: string;
  quickViewTo: string;
  quickViewInclusive: string;
  quickViewDescriptionHeading: string;
  quickViewPerformanceCategoriesHeading: string;
  quickViewPaintingThemesHeading: string;
  quickViewPaintingThemesIntro: string;
  quickViewRulesHeading: string;
  quickViewRuleSingular: string;
  quickViewRulePlural: string;
  quickViewRulesSoon: string;
  quickViewInfoNotice: string;
  closeBtn: string;

  // Registration Modal
  regModalCloseAria: string;
  regVerificationRequiredTitle: string;
  regVerificationDefaultMsg: string;
  backToEvents: string;
  regConfirmedTitle: string;
  regConfirmedIsRegisteredFor: string;
  regUniqueIdLabel: string;
  regParticipantLabel: string;
  regDobLabel: string;
  regParentGuardianLabel: string;
  regScheduleLabel: string;
  downloadPdfReceipt: string;
  preparingPdf: string;
  regFreeBannerFree: string;
  regFreeBannerDetailsPrefix: string;
  regFreeBannerDetailsSuffix: string;
  seatsRemainingText: string;
  regAgeCategoriesHeading: string;
  regFormHeading: string;
  regChildFullNameLabel: string;
  regChildFullNamePlaceholder: string;
  regChildDobLabel: string;
  regParentNameLabel: string;
  regParentNamePlaceholder: string;
  regParentPhoneLabel: string;
  regParentPhonePlaceholder: string;
  regAddressLabel: string;
  regAddressPlaceholder: string;
  cancelBtn: string;
  submittingBtn: string;
  confirmRegistrationBtn: string;
  regClosedBanner: string;
  regFullBanner: string;
  errEventClosed: string;
  errCapacityFull: string;
  errDobNotEligible: string;
  errEnterDobFirst: string;
  errInvalidMobile: string;
  errMobileRequired: string;
  errMobileLettersOrSymbols: string;
  errMobileFormattingError: string;
  errMobileLength: string;
  errMobileStartDigit: string;
  errMobileFakePattern: string;
  mobileFieldHint: string;
  errUnexpectedResponse: string;
  errNetworkRegister: string;
  errPdfFailedPrefix: string;

  // Eligibility / Age strings
  ageInvalidDate: string;
  ageBeforeEventError: string;
  ageExceeds21Error: string;
  ageEnterValidDob: string;
  ageOpenToAll: string;
  ageEligiblePrefix: string;
  ageDobRangePrefix: string;
  ageOrJoiner: string;
  ageYearSingular: string;
  ageYearPlural: string;
  ageMonthSingular: string;
  ageMonthPlural: string;

  // Receipt Lookup Modal
  lookupTitle: string;
  lookupCloseAria: string;
  lookupDescription: string;
  lookupRegIdLabel: string;
  lookupRegIdPlaceholder: string;
  lookupPhoneLabel: string;
  lookupPhonePlaceholder: string;
  lookupSearching: string;
  lookupSubmit: string;
  lookupUnexpectedError: string;
  lookupNotFoundError: string;
  lookupNetworkError: string;

  // Status labels
  statusRegistered: string;
  statusConfirmed: string;
  statusCheckedIn: string;
  statusCancelled: string;
  statusPendingReview: string;

  // Footer
  footerSummary: string;
  footerFindReceipt: string;
  footerAdminLogin: string;
  footerContactHeading: string;
  footerQuickLinksHeading: string;
  footerEventScheduleHeading: string;
  footerFreeEntryNote: string;

  // PDF Receipt
  pdfSubtitle: string;
  pdfUniqueIdLabel: string;
  pdfStatusLabel: string;
  pdfEventDetailsHeading: string;
  pdfEventNameLabel: string;
  pdfAgeCategoryLabel: string;
  pdfEventDateLabel: string;
  pdfReportingTimeLabel: string;
  pdfStartTimeLabel: string;
  pdfVenueLabel: string;
  pdfParticipantHeading: string;
  pdfParticipantNameLabel: string;
  pdfDobLabel: string;
  pdfAgeOnEventLabel: string;
  pdfParentLabel: string;
  pdfMobileLabel: string;
  pdfAddressLabel: string;
  pdfResponsesHeading: string;
  pdfRulesHeading: string;
  pdfYes: string;
  pdfNo: string;
  pdfFooterPrefix: string;
  pdfFooterInstruction: string;
  mandatoryPassInstruction: string;
  pdfMandatoryPassHeading: string;
  pdfPassBadge: string;

  // Admin Portal
  adminLoginTitle: string;
  adminLoginSubtitle: string;
  adminApiUnreachableTitle: string;
  adminEnvNotConfiguredTitle: string;
  adminEmailLabel: string;
  adminEmailPlaceholder: string;
  adminPasswordLabel: string;
  adminPasswordPlaceholder: string;
  adminSignInBtn: string;
  adminSigningInBtn: string;
  adminInvalidServerResp: string;
  adminLoginFailed: string;
  adminReachServerFailed: string;
  adminSignedInAs: string;
  adminSignOut: string;
  adminTabOverview: string;
  adminTabRegistrations: string;
  adminTabEvents: string;
  adminTabDatabase: string;
  adminBreadcrumbRoot: string;
  adminTitleOverview: string;
  adminTitleRegistrations: string;
  adminTitleEvents: string;
  adminTitleDatabase: string;
  adminRefreshData: string;
  adminTotalRegistrations: string;
  adminActiveWord: string;
  adminCheckedInWord: string;
  adminCancelledWord: string;
  adminRegistrationsToday: string;
  adminSubmittedToday: string;
  adminEventsStatus: string;
  adminAcceptingEntries: string;
  adminDayWiseCount: string;
  adminPerEventTitle: string;
  adminDownloadAllEvents: string;
  adminDownloadXlsx: string;
  adminColPrefix: string;
  adminColEventCategories: string;
  adminColEventDate: string;
  adminColStatus: string;
  adminColActiveCount: string;
  adminColExcelExport: string;
  adminStatusOpen: string;
  adminStatusDisabled: string;
  adminStatusEnabled: string;
  adminLatestRegistrations: string;
  adminViewAll: string;
  adminNoRegistrationsYet: string;
  adminColRegId: string;
  adminColParticipant: string;
  adminColEvent: string;
  adminColCategory: string;
  adminColMobile: string;
  adminColRegisteredIst: string;
  adminSearchPlaceholder: string;
  adminAllEvents: string;
  adminAllCategories: string;
  adminAllEventDates: string;
  adminAllStatuses: string;
  adminFilterRegDate: string;
  adminClearFilters: string;
  adminFilteredSuffix: string;
  adminFlaggedTitle: string;
  adminFlaggedDesc: string;
  adminParentPrefix: string;
  adminSubmittedMobile: string;
  adminAddressShort: string;
  adminMatchesExistingIds: string;
  adminApprove: string;
  adminReject: string;
  adminHistDupTitle: string;
  adminHistDupDesc: string;
  adminDismiss: string;
  adminShowingCountBefore: string;
  adminShowingCountMiddle: string;
  adminShowingCountAfter: string;
  adminSelectedSuffix: string;
  adminDeleteSelected: string;
  adminConfirmDeleteBtn: string;
  adminDeletingBtn: string;
  adminCleanUpDemo: string;
  adminConfirmDemoCleanup: string;
  adminCleaningBtn: string;
  adminNoRegMatchFilters: string;
  adminColChildName: string;
  adminColDob: string;
  adminColParentGuardian: string;
  adminColAddressLocality: string;
  adminColEventName: string;
  adminColAgeCategory: string;
  adminColRegDate: string;
  adminColActions: string;
  adminNotProvided: string;
  adminPdfBtn: string;
  adminEditBtn: string;
  adminDeleteBtn: string;
  adminConfirmShort: string;
  adminNoShort: string;

  // Admin Events Manager
  adminEventsTitle: string;
  adminEventsSubtitle: string;
  adminColDateTime: string;
  adminColRegCount: string;
  adminColManage: string;
  adminAgeCategorySingular: string;
  adminAgeCategoryPlural: string;
  adminQuestionSingular: string;
  adminQuestionPlural: string;
  adminAgeGroupsBtn: string;
  adminRulesBtn: string;
  adminQuestionsBtn: string;
  adminExcelBtn: string;
  adminEditEventTitle: string;
  adminFieldEventName: string;
  adminFieldSubtitleDesc: string;
  adminFieldEventDate: string;
  adminFieldIdPrefix: string;
  adminFieldReportingTime: string;
  adminFieldStartTime: string;
  adminFieldVenue: string;
  adminSaving: string;
  adminSaveChanges: string;
  adminRulesModalTitlePrefix: string;
  adminConfiguredRules: string;
  adminRulesOrderNote: string;
  adminNoRulesConfigured: string;
  adminEditRuleNumberPrefix: string;
  adminAddNewRule: string;
  adminRulePlaceholder: string;
  adminCancelEdit: string;
  adminUpdateRule: string;
  adminAddRule: string;
  adminAgeCatModalTitlePrefix: string;
  adminEditAgeCategory: string;
  adminAddAgeCategory: string;
  adminCodeLabel: string;
  adminLabelLabel: string;
  adminDobStartLabel: string;
  adminDobEndLabel: string;
  adminSaveAgeCategory: string;
  adminQuestionsModalTitlePrefix: string;
  adminConfiguredQuestions: string;
  adminNoQuestionsYet: string;
  adminAddNewQuestion: string;
  adminEditQuestion: string;
  adminQuestionLabelField: string;
  adminQuestionLabelPlaceholder: string;
  adminFieldTypeLabel: string;
  adminSortOrderLabel: string;
  adminOptionsLabel: string;
  adminOptionsPlaceholder: string;
  adminRequiredCheckbox: string;
  adminActiveCheckbox: string;
  adminSaveQuestion: string;
  adminDeleteQuestionConfirm: string;
  adminDeleteAgeCatConfirm: string;

  // Admin Registration Modal
  adminManageRegTitle: string;
  adminEventPrefixLabel: string;
  adminRegisteredLabel: string;
  adminStatusLabel: string;
  adminParentMobileLabel: string;
  adminEventResponsesHeading: string;
  adminUploadedDocLabel: string;
  adminOpenSignedFile: string;
  adminViewAttachment: string;
  adminGeneratingLink: string;
  adminDeleteRegistration: string;

  // Database Tab
  adminDbConnectedTitle: string;
  adminDbConnectedSubtitle: string;
  adminDbReady: string;
  adminDbMissing: string;
  adminDbConnectedShort: string;
  adminDbOptionalMissing: string;
  adminSqlTitle: string;
  adminSqlSubtitle: string;
  adminSqlEnhancementDesc: string;
  adminCopySql: string;
  adminCopySqlScript: string;
  adminCopied: string;
  adminOpenWord: string;
  adminClosedWord: string;
  adminViewAllRegistrations: string;
  adminFieldTypeText: string;
  adminFieldTypeTextarea: string;
  adminFieldTypeSelect: string;
  adminFieldTypeNumber: string;
  adminFieldTypeCheckbox: string;
  adminDay1Option: string;
  adminDay2Option: string;
  adminPublicVisitorsSee: string;
  adminKeyLabel: string;
  adminTypeLabel: string;
  adminHiddenLabel: string;
  adminUpdateQuestion: string;
  adminAddQuestion: string;
  adminDobShort: string;
  adminMobileShort: string;
  adminParentShort: string;
  adminEventShort: string;
  adminDownloadPdfTooltip: string;
  adminDeleteRegTooltip: string;
  adminEditEventTooltip: string;
  adminMoveRuleUpTooltip: string;
  adminMoveRuleDownTooltip: string;
  adminEditRuleTooltip: string;
  adminDeleteRuleTooltip: string;
  adminOptionalTag: string;
  adminAgeMismatchTitle: string;
  adminAgeMismatchDesc: string;
  adminDeletedPrefix: string;
  adminParticipantCleanupSuffix: string;
  adminApprovedPrefix: string;
  adminRejectedPrefix: string;
  adminBulkCleanedBefore: string;
  adminBulkCleanedMiddle: string;
  adminBulkCleanedAfter: string;
  adminDeleteFailed: string;
  adminReviewUpdateFailed: string;
  adminBulkCleanupFailed: string;
  adminNetworkActionError: string;
}

export const EN_TRANSLATIONS: TranslationDictionary = {
  brandName: 'Pushp Baal Mela 6.0',
  langEnglish: 'English',
  langHindi: 'हिन्दी',
  navEvents: 'Events',
  navEligibility: 'Eligibility',
  navFindReceipt: 'Find Registration Pass',
  navAdminConsole: 'Organising Committee Console',
  navPublicWebsite: 'Public Website',
  navOpenMenu: 'Open navigation menu',
  navCloseMenu: 'Close navigation menu',
  freeEntryTag: 'FREE ENTRY',

  heroDates: 'Saturday, 9 January & Sunday, 10 January 2027',
  heroLocationShort: 'Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  heroJoyfulTagline: 'A Joyful New Year Children’s Carnival of Art, Stage & Smiles',
  heroTitle: 'Pushp Baal Mela 6.0',
  heroDescriptionBeforeVenue:
    'Two colourful days of painting, costumes, talent, and precious family memories at',
  heroDescriptionAfterVenue:
    'Explore all four carnival competitions below and enter your child’s date of birth to discover eligible events and register online.',
  heroPrimaryCta: 'Check DOB Eligibility',
  heroExploreEventsCta: 'Explore 4 Events',
  heroSecondaryCta: 'Find Registration Pass',
  heroStatDatesLabel: 'Event Dates',
  heroStatDatesValue: 'Sat 9 & Sun 10 Jan 2027',
  heroStatCategoriesLabel: 'Categories',
  heroStatEventsSuffix: 'Events',
  heroStatVenueLabel: 'Venue',
  heroStatVenueValue: 'Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  heroImageAlt:
    'Children celebrating and participating in arts, stage performances, and games at Pushp Baal Mela 6.0 in Udaipur',

  apiFailedTitle: 'Backend API connection failed',
  dbPendingTitle: 'Database connection pending',
  dbAwaitingTablesTitle: 'Database tables awaiting verification',
  dbErrorTitle: 'Database connection error',
  apiFailedDefaultMsg: 'Unable to reach the backend API.',
  dbPendingDefaultMsg:
    'Connect your existing Supabase project credentials in environment variables to publish events and accept live registrations.',
  missingTablesPrefix: 'Missing tables:',
  dbQueryErrorDefault: 'Unable to load events from the database.',
  retryConnection: 'Retry Connection',
  openAdminSetup: 'Open Admin Setup',
  unableToLoadEvents: 'Unable to Load Events',
  dbCredsRequired: 'Database Credentials Required',
  noEventsPublished: 'No Events Published Yet',
  dbCredsInstructions:
    'Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in server environment variables.',
  noEventsDatabase: 'No events are currently available from the database.',
  organisingCommitteeLogin: 'Organising Committee Login',
  regConfirmedBanner: 'Registration Confirmed:',
  regConfirmedBannerHint:
    'Download your Registration Pass anytime using Find Registration Pass.',

  step01Label: 'Step 01 · Four Event Categories',
  step01Title: 'Explore Mela Events',
  quickViewAction: 'Quick View',
  ageCriteriaNotConfigured: 'Age criteria not configured',

  step02Label: 'Step 02 · Automatic Eligibility Check',
  step02Title: 'Enter Your Child’s Date of Birth',
  step02DescriptionBeforeBrand:
    'Enter your child’s date of birth and our system will automatically identify the competitions they are eligible for under official',
  step02DescriptionAfterBrand: 'age cutoffs.',
  childDobLabel: 'Child Date of Birth',
  clearDob: 'Clear DOB',
  dobDayLabel: 'Day',
  dobMonthLabel: 'Month',
  dobYearLabel: 'Year',
  dobSelectDay: 'Select Day',
  dobSelectMonth: 'Select Month',
  dobSelectYear: 'Select Year',
  dobSearchYearPlaceholder: 'Search year...',
  dobNoYearFound: 'No matching year',
  dobValidPrompt: 'Please select a valid date of birth.',
  calculatedAgeLabel: 'Age on Saturday, 9 Jan 2027:',
  eligibleForPrefix: 'Eligible for',
  eligibleStarPrefix: 'Your little star is eligible for',
  eligibleStarSuffix: '!',
  noEligibleEventForDob: 'No eligible event for this DOB',
  eligibilityResultHeading: 'Eligibility Result',
  noEventAvailableForDob:
    'No event is currently available for this date of birth.',
  noEventAvailableForDobHint:
    'Use Quick View on the event cards above to check the official age groups and DOB eligibility ranges for each competition.',
  dateLabel: 'Date:',
  timeLabel: 'Time:',
  venueLabel: 'Venue:',
  onwardsSuffix: 'onwards',
  reportingLabel: 'Reporting',
  startsLabel: 'Start',
  toBeAnnounced: 'To be announced',
  registrationClosed: 'Registration Closed',
  viewDetailsAndRegister: 'View Details & Register',
  viewEventDetails: 'View Event Details',

  quickViewCloseAria: 'Close quick view',
  quickViewEventDate: 'Event Date',
  quickViewReportingTime: 'Reporting Time',
  quickViewCompetitionStartTime: 'Competition Start Time',
  quickViewStartTime: 'Start Time',
  quickViewVenue: 'Venue',
  quickViewAgeGroupHeading: 'Eligible Age Group & DOB Criteria',
  quickViewDobPrefix: 'DOB:',
  quickViewTo: 'to',
  quickViewInclusive: '(inclusive)',
  quickViewDescriptionHeading: 'Event Description & Activity Information',
  quickViewPerformanceCategoriesHeading: 'Performance Categories',
  quickViewPaintingThemesHeading: 'Painting Themes & Suggested Topics',
  quickViewPaintingThemesIntro:
    'Participants may choose ANY ONE topic from the following six broad themes.',
  quickViewRulesHeading: 'Rules & Guidelines',
  quickViewRuleSingular: 'rule',
  quickViewRulePlural: 'rules',
  quickViewRulesSoon: 'Event rules will be announced soon.',
  quickViewInfoNotice:
    'To register for this competition, close this window and enter your child’s Date of Birth in Step 02 to verify eligibility.',
  closeBtn: 'Close',

  regModalCloseAria: 'Close registration modal',
  regVerificationRequiredTitle: 'Verification Required',
  regVerificationDefaultMsg:
    'Your registration requires verification. Please contact the organising committee.',
  backToEvents: 'Back to Events',
  regConfirmedTitle: 'Registration Confirmed',
  regConfirmedIsRegisteredFor: 'is registered for',
  regUniqueIdLabel: 'Unique Registration ID',
  regParticipantLabel: 'Participant',
  regDobLabel: 'Date of Birth',
  regParentGuardianLabel: 'Parent / Guardian',
  regScheduleLabel: 'Schedule',
  downloadPdfReceipt: 'Download Registration Pass (PDF)',
  preparingPdf: 'Preparing Registration Pass...',
  regFreeBannerFree: 'Registration Fee: FREE',
  regFreeBannerDetailsPrefix:
    'Limited seats (First Come, First Served) · No on-the-spot registration · Carry your Registration Pass (ID:',
  regFreeBannerDetailsSuffix: ') on event day',
  seatsRemainingText: 'seats remaining',
  regAgeCategoriesHeading: 'Age Categories & DOB Cutoffs',
  regFormHeading: 'Participant Registration Form',
  regChildFullNameLabel: 'Child Full Name',
  regChildFullNamePlaceholder: "Enter participant's full name",
  regChildDobLabel: 'Child Date of Birth',
  regParentNameLabel: 'Parent / Guardian Name',
  regParentNamePlaceholder: 'Parent or guardian full name',
  regParentPhoneLabel: 'Parent Mobile Number',
  regParentPhonePlaceholder: '10-digit Indian mobile (starts with 6–9)',
  regAddressLabel: 'Address / Locality',
  regAddressPlaceholder: 'Area, Udaipur',
  cancelBtn: 'Cancel',
  submittingBtn: 'Submitting...',
  confirmRegistrationBtn: 'Confirm Registration',
  regClosedBanner:
    'Registrations for this event are currently disabled by the organising committee.',
  regFullBanner:
    'All seats for this event have been filled (First Come, First Served).',
  errEventClosed: 'Registrations for this event are currently closed.',
  errCapacityFull:
    'All seats for this event have been filled (First Come, First Served).',
  errDobNotEligible: 'Child date of birth is not eligible for this event.',
  errEnterDobFirst:
    'Please enter the child’s date of birth to verify eligibility.',
  errInvalidMobile:
    'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
  errMobileRequired: 'Please enter the parent mobile number.',
  errMobileLettersOrSymbols:
    'Mobile number must contain digits only (letters or special symbols are not allowed).',
  errMobileFormattingError:
    'Enter 10 digits continuously without spaces or hyphens (e.g., 9829012345).',
  errMobileLength:
    'Mobile number must be exactly 10 digits (or +91 followed by 10 digits).',
  errMobileStartDigit:
    'Invalid Indian mobile number. It must start with 6, 7, 8, or 9.',
  errMobileFakePattern:
    'Please enter a genuine parent mobile number (repeated or sequential placeholder numbers are not accepted).',
  mobileFieldHint: 'Enter 10 digits without spaces (starting with 6, 7, 8, or 9).',
  errUnexpectedResponse:
    'Server returned an unexpected response. Please try again.',
  errNetworkRegister:
    'Network error while submitting registration. Please try again.',
  errPdfFailedPrefix: 'Registration succeeded, but Registration Pass PDF download failed:',

  ageInvalidDate: 'Invalid date',
  ageBeforeEventError: 'Date of birth must be earlier than Saturday, 9 January 2027.',
  ageExceeds21Error:
    'Participant age exceeds 21 years for Pushp Baal Mela 6.0 children events.',
  ageEnterValidDob: 'Please enter a valid date of birth.',
  ageOpenToAll: 'Open to all participants',
  ageEligiblePrefix: 'Eligible',
  ageDobRangePrefix: 'DOB must fall within',
  ageOrJoiner: ' or ',
  ageYearSingular: 'year',
  ageYearPlural: 'years',
  ageMonthSingular: 'month',
  ageMonthPlural: 'months',

  lookupTitle: 'Find & Download Registration Pass',
  lookupCloseAria: 'Close modal',
  lookupDescription:
    'Enter your event-specific Registration ID and the parent mobile number used during registration to download your PDF Registration Pass.',
  lookupRegIdLabel: 'Registration ID',
  lookupRegIdPlaceholder: 'Enter your Registration ID',
  lookupPhoneLabel: 'Parent Mobile Number',
  lookupPhonePlaceholder: '10-digit Indian mobile number',
  lookupSearching: 'Searching...',
  lookupSubmit: 'Find Registration Pass',
  lookupUnexpectedError: 'Lookup service returned an unexpected response.',
  lookupNotFoundError: 'Registration not found.',
  lookupNetworkError:
    'Unable to look up registration right now. Please try again.',

  statusRegistered: 'Registered',
  statusConfirmed: 'Confirmed',
  statusCheckedIn: 'Checked In',
  statusCancelled: 'Cancelled',
  statusPendingReview: 'Pending Review',

  footerSummary:
    'Saturday, 9 January & Sunday, 10 January 2027 · Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  footerFindReceipt: 'Find Registration Pass',
  footerAdminLogin: 'Organising Committee Login',
  footerContactHeading: 'Contact & Helpline',
  footerQuickLinksHeading: 'Portal Links',
  footerEventScheduleHeading: 'Dates & Venue',
  footerFreeEntryNote: 'Free Entry · Free Online Registration · No On-the-Spot Entries',

  pdfSubtitle: 'Official Participant Registration Pass',
  pdfUniqueIdLabel: 'UNIQUE REGISTRATION ID',
  pdfStatusLabel: 'PASS STATUS',
  pdfEventDetailsHeading: 'Event Details',
  pdfEventNameLabel: 'Event Name',
  pdfAgeCategoryLabel: 'Age Category',
  pdfEventDateLabel: 'Event Date',
  pdfReportingTimeLabel: 'Reporting Time',
  pdfStartTimeLabel: 'Start Time',
  pdfVenueLabel: 'Venue',
  pdfParticipantHeading: 'Participant & Guardian Details',
  pdfParticipantNameLabel: 'Participant Name',
  pdfDobLabel: 'Date of Birth',
  pdfAgeOnEventLabel: 'Age on Saturday, 9 Jan 2027',
  pdfParentLabel: 'Parent / Guardian',
  pdfMobileLabel: 'Mobile Number',
  pdfAddressLabel: 'Address / Locality',
  pdfResponsesHeading: 'Event-Specific Responses',
  pdfRulesHeading: 'Event Guidelines & Rules',
  pdfYes: 'Yes',
  pdfNo: 'No',
  pdfFooterPrefix: 'Registered on',
  pdfFooterInstruction: 'Carry this Registration Pass on event day.',
  mandatoryPassInstruction:
    'Participants must carry their Registration Pass with them on the day of the event.',
  pdfMandatoryPassHeading: 'IMPORTANT ENTRY INSTRUCTION',
  pdfPassBadge: 'REGISTRATION PASS',

  adminLoginTitle: 'Administrator Login',
  adminLoginSubtitle:
    'Sign in with your Supabase administrator credentials to manage Pushp Baal Mela 6.0 registrations, events, and exports.',
  adminApiUnreachableTitle: 'Backend API Unreachable',
  adminEnvNotConfiguredTitle: 'Supabase Environment Variables Not Configured',
  adminEmailLabel: 'Administrator Email',
  adminEmailPlaceholder: 'committee@example.org',
  adminPasswordLabel: 'Password',
  adminPasswordPlaceholder: 'Enter password',
  adminSignInBtn: 'Sign In to Admin Dashboard',
  adminSigningInBtn: 'Signing in...',
  adminInvalidServerResp: 'Server returned an invalid response.',
  adminLoginFailed: 'Login failed.',
  adminReachServerFailed: 'Unable to reach server for authentication.',
  adminSignedInAs: 'Signed in as',
  adminSignOut: 'Sign Out',
  adminTabOverview: 'Overview & Stats',
  adminTabRegistrations: 'Registrations',
  adminTabEvents: 'Events & Rules',
  adminTabDatabase: 'Database Setup',
  adminBreadcrumbRoot: 'Admin Dashboard',
  adminTitleOverview: 'Registration Overview & Statistics',
  adminTitleRegistrations: 'Participant Registration Management',
  adminTitleEvents: 'Events, Age Categories & Rules',
  adminTitleDatabase: 'Supabase Integration & Schema',
  adminRefreshData: 'Refresh Data',
  adminTotalRegistrations: 'Total Registrations',
  adminActiveWord: 'active',
  adminCheckedInWord: 'checked in',
  adminCancelledWord: 'cancelled',
  adminRegistrationsToday: 'Registrations Today (IST)',
  adminSubmittedToday: 'Submitted today',
  adminEventsStatus: 'Events Status',
  adminAcceptingEntries: 'Accepting online entries',
  adminDayWiseCount: 'Day-Wise Count',
  adminPerEventTitle: 'Per-Event, Age-Category Counts & Separate Excel Exports',
  adminDownloadAllEvents: 'Download All Events',
  adminDownloadXlsx: 'Download .xlsx',
  adminColPrefix: 'Prefix',
  adminColEventCategories: 'Event & Age Categories',
  adminColEventDate: 'Event Date',
  adminColStatus: 'Status',
  adminColActiveCount: 'Active Count',
  adminColExcelExport: 'Excel Export',
  adminStatusOpen: 'Open',
  adminStatusDisabled: 'Disabled',
  adminStatusEnabled: 'Enabled',
  adminLatestRegistrations: 'Latest Registrations',
  adminViewAll: 'View All',
  adminNoRegistrationsYet: 'No participant registrations recorded yet.',
  adminColRegId: 'Registration ID',
  adminColParticipant: 'Participant',
  adminColEvent: 'Event',
  adminColCategory: 'Category',
  adminColMobile: 'Mobile',
  adminColRegisteredIst: 'Registered (IST)',
  adminSearchPlaceholder: 'Search ID, child, parent, phone...',
  adminAllEvents: 'All Events',
  adminAllCategories: 'All Categories',
  adminAllEventDates: 'All Event Dates',
  adminAllStatuses: 'All Statuses',
  adminFilterRegDate: 'Registration Date:',
  adminClearFilters: 'Clear Filters',
  adminFilteredSuffix: '(Filtered)',
  adminFlaggedTitle: 'Submissions Flagged for Admin Review',
  adminFlaggedDesc:
    'These registrations matched an existing Child Name + Parent Name with a different mobile number and address. Review and approve or reject them below.',
  adminParentPrefix: 'Parent:',
  adminSubmittedMobile: 'Submitted Mobile:',
  adminAddressShort: 'Address:',
  adminMatchesExistingIds: 'Matches existing ID(s):',
  adminApprove: 'Approve',
  adminReject: 'Reject',
  adminHistDupTitle: 'Historical Duplicate Entries Detected',
  adminHistDupDesc:
    'These records were preserved for committee review. New duplicate registrations across events are strictly blocked.',
  adminDismiss: 'Dismiss',
  adminShowingCountBefore: 'Showing',
  adminShowingCountMiddle: 'of',
  adminShowingCountAfter: 'registration(s)',
  adminSelectedSuffix: 'selected',
  adminDeleteSelected: 'Delete Selected',
  adminConfirmDeleteBtn: 'Confirm Delete',
  adminDeletingBtn: 'Deleting...',
  adminCleanUpDemo: 'Clean Up Demo Registrations',
  adminConfirmDemoCleanup: 'Confirm Demo Cleanup',
  adminCleaningBtn: 'Cleaning...',
  adminNoRegMatchFilters: 'No registrations match the current search and filters.',
  adminColChildName: 'Child Name',
  adminColDob: 'Date of Birth',
  adminColParentGuardian: 'Parent / Guardian',
  adminColAddressLocality: 'Address / Locality',
  adminColEventName: 'Event Name',
  adminColAgeCategory: 'Age Category',
  adminColRegDate: 'Reg. Date',
  adminColActions: 'Actions',
  adminNotProvided: 'Not Provided',
  adminPdfBtn: 'PDF',
  adminEditBtn: 'Edit',
  adminDeleteBtn: 'Delete',
  adminConfirmShort: 'Confirm',
  adminNoShort: 'No',

  adminEventsTitle: 'Events, Age Categories, Rules & Questions',
  adminEventsSubtitle:
    'Toggle registrations per event, manage DOB cutoffs, edit rules & questions, and export separate Excel sheets.',
  adminColDateTime: 'Date & Time',
  adminColRegCount: 'Reg. Count',
  adminColManage: 'Manage',
  adminAgeCategorySingular: 'age category',
  adminAgeCategoryPlural: 'age categories',
  adminQuestionSingular: 'question',
  adminQuestionPlural: 'questions',
  adminAgeGroupsBtn: 'Age Groups',
  adminRulesBtn: 'Rules',
  adminQuestionsBtn: 'Questions',
  adminExcelBtn: 'Excel',
  adminEditEventTitle: 'Edit Event Details',
  adminFieldEventName: 'Event Name',
  adminFieldSubtitleDesc: 'Subtitle / Description',
  adminFieldEventDate: 'Event Date',
  adminFieldIdPrefix: 'ID Prefix',
  adminFieldReportingTime: 'Reporting Time (HH:MM:SS)',
  adminFieldStartTime: 'Start Time (HH:MM:SS)',
  adminFieldVenue: 'Venue',
  adminSaving: 'Saving...',
  adminSaveChanges: 'Save Changes',
  adminRulesModalTitlePrefix: 'Event Rules & Guidelines',
  adminConfiguredRules: 'Configured Rules',
  adminRulesOrderNote: 'Displayed in this exact order before registration',
  adminNoRulesConfigured: 'No rules configured yet for',
  adminEditRuleNumberPrefix: 'Edit Rule #',
  adminAddNewRule: 'Add New Rule',
  adminRulePlaceholder:
    'Enter rule or guideline text (line breaks and paragraphs are preserved)...',
  adminCancelEdit: 'Cancel Edit',
  adminUpdateRule: 'Update Rule',
  adminAddRule: 'Add Rule',
  adminAgeCatModalTitlePrefix: 'Age Categories',
  adminEditAgeCategory: 'Edit Age Category',
  adminAddAgeCategory: 'Add Age Category',
  adminCodeLabel: 'Code (e.g. JUNIOR)',
  adminLabelLabel: 'Label (e.g. 8–10 Years)',
  adminDobStartLabel: 'DOB Start',
  adminDobEndLabel: 'DOB End',
  adminSaveAgeCategory: 'Save Age Category',
  adminQuestionsModalTitlePrefix: 'Questions for',
  adminConfiguredQuestions: 'Configured Questions',
  adminNoQuestionsYet: 'No custom questions added for this event yet.',
  adminAddNewQuestion: 'Add New Question',
  adminEditQuestion: 'Edit Question',
  adminQuestionLabelField: 'Question Label',
  adminQuestionLabelPlaceholder: 'Enter question text for parents',
  adminFieldTypeLabel: 'Field Type',
  adminSortOrderLabel: 'Sort Order',
  adminOptionsLabel: 'Dropdown Options (comma-separated)',
  adminOptionsPlaceholder: 'Option A, Option B, Option C',
  adminRequiredCheckbox: 'Required',
  adminActiveCheckbox: 'Active',
  adminSaveQuestion: 'Save Question',
  adminDeleteQuestionConfirm: 'Delete this custom question?',
  adminDeleteAgeCatConfirm: 'Remove this age category?',

  adminManageRegTitle: 'Manage Registration',
  adminEventPrefixLabel: 'Event:',
  adminRegisteredLabel: 'Registered:',
  adminStatusLabel: 'Status',
  adminParentMobileLabel: 'Parent Mobile',
  adminEventResponsesHeading: 'Event-Specific Responses',
  adminUploadedDocLabel: 'Uploaded File / Document',
  adminOpenSignedFile: 'Open Signed File (2 min)',
  adminViewAttachment: 'View Attachment',
  adminGeneratingLink: 'Generating Link...',
  adminDeleteRegistration: 'Delete Registration',

  adminDbConnectedTitle: 'Existing Supabase Tables Connected',
  adminDbConnectedSubtitle:
    'Connected directly to your existing database schema without altering or dropping tables.',
  adminDbReady: 'Ready',
  adminDbMissing: 'Missing',
  adminDbConnectedShort: 'Connected',
  adminDbOptionalMissing: 'Optional — run SQL below to install',
  adminSqlTitle: 'Optional Non-Destructive SQL Enhancement',
  adminSqlSubtitle:
    'Safe CREATE TABLE IF NOT EXISTS statements only. Never drops or truncates existing data.',
  adminSqlEnhancementDesc:
    'Adds event_rules, private storage bucket, and atomic cleanup functions.',
  adminCopySql: 'Copy SQL',
  adminCopySqlScript: 'Copy SQL Script',
  adminCopied: 'Copied',
  adminOpenWord: 'open',
  adminClosedWord: 'closed',
  adminViewAllRegistrations: 'View All Registrations',
  adminFieldTypeText: 'Short Text',
  adminFieldTypeTextarea: 'Long Text',
  adminFieldTypeSelect: 'Dropdown Select',
  adminFieldTypeNumber: 'Number',
  adminFieldTypeCheckbox: 'Checkbox Confirmation',
  adminDay1Option: 'Day 1 – Saturday, 9 January 2027',
  adminDay2Option: 'Day 2 – Sunday, 10 January 2027',
  adminPublicVisitorsSee: 'Public visitors currently see:',
  adminKeyLabel: 'Key:',
  adminTypeLabel: 'Type:',
  adminHiddenLabel: 'Hidden',
  adminUpdateQuestion: 'Update Question',
  adminAddQuestion: 'Add Question',
  adminDobShort: 'DOB:',
  adminMobileShort: 'Mobile:',
  adminParentShort: 'Parent:',
  adminEventShort: 'Event:',
  adminDownloadPdfTooltip: 'Download Registration Pass (PDF)',
  adminDeleteRegTooltip: 'Delete Registration',
  adminEditEventTooltip: 'Edit Event Details',
  adminMoveRuleUpTooltip: 'Move rule up',
  adminMoveRuleDownTooltip: 'Move rule down',
  adminEditRuleTooltip: 'Edit rule',
  adminDeleteRuleTooltip: 'Delete rule',
  adminOptionalTag: '(optional)',
  adminAgeMismatchTitle: 'Administrator Review Needed: One Minute Age Label vs DOB Range',
  adminAgeMismatchDesc:
    'One Minute Performance Competition uses DOB range 10 Jan 2019 – 9 Jan 2021 (ages ~6–8 years on Sat, 9 Jan 2027) while its category label currently reads "5 to 8 Years" to prevent overlap with Fancy Dress (10 Jan 2021 – 9 Jan 2024). Confirm or update the category label/range below if required.',
  adminDeletedPrefix: 'Deleted',
  adminParticipantCleanupSuffix: 'and removed unreferenced participant record.',
  adminApprovedPrefix: 'Approved flagged registration',
  adminRejectedPrefix: 'Cancelled flagged registration',
  adminBulkCleanedBefore: 'Removed',
  adminBulkCleanedMiddle: 'registration(s) and cleaned up',
  adminBulkCleanedAfter: 'unreferenced participant record(s).',
  adminDeleteFailed: 'Failed to delete registration.',
  adminReviewUpdateFailed: 'Failed to update review status.',
  adminBulkCleanupFailed: 'Bulk cleanup failed.',
  adminNetworkActionError: 'Network error while completing admin action.',
};

export const HI_TRANSLATIONS: TranslationDictionary = {
  brandName: 'पुष्प बाल मेला 6.0',
  langEnglish: 'English',
  langHindi: 'हिन्दी',
  navEvents: 'प्रतियोगिताएँ',
  navEligibility: 'पात्रता जांच',
  navFindReceipt: 'पंजीकरण पास खोजें',
  navAdminConsole: 'आयोजन समिति कंसोल',
  navPublicWebsite: 'मुख्य वेबसाइट',
  navOpenMenu: 'नेविगेशन मेनू खोलें',
  navCloseMenu: 'नेविगेशन मेनू बंद करें',
  freeEntryTag: 'प्रवेश निःशुल्क',

  heroDates: 'शनिवार, 9 जनवरी एवं रविवार, 10 जनवरी 2027',
  heroLocationShort: 'Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  heroJoyfulTagline: 'रचनात्मकता, मंच प्रतिभा और नन्हे सितारों का आनंदमय नववर्ष उत्सव',
  heroTitle: 'पुष्प बाल मेला 6.0',
  heroDescriptionBeforeVenue:
    'चित्रकला, फैंसी ड्रेस, मंच प्रतिभा और प्यारी पारिवारिक यादों से भरे दो रंगारंग दिन — स्थान:',
  heroDescriptionAfterVenue:
    'नीचे दी गई चारों प्रतियोगिताओं की जानकारी देखें और अपने बच्चे की जन्म तिथि चुनकर पात्रता जांचें एवं ऑनलाइन पंजीकरण करें।',
  heroPrimaryCta: 'जन्मतिथि पात्रता जांचें',
  heroExploreEventsCta: '4 प्रतियोगिताएँ देखें',
  heroSecondaryCta: 'पंजीकरण पास खोजें',
  heroStatDatesLabel: 'कार्यक्रम तिथियाँ',
  heroStatDatesValue: 'शनि 9 व रवि 10 जन 2027',
  heroStatCategoriesLabel: 'प्रतियोगिताएँ',
  heroStatEventsSuffix: 'प्रतियोगिताएँ',
  heroStatVenueLabel: 'स्थान',
  heroStatVenueValue: 'Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  heroImageAlt:
    'उदयपुर में पुष्प बाल मेला 6.0 में कला, मंच प्रस्तुति और खेलों का आनंद लेते बच्चे',

  apiFailedTitle: 'बैकएंड सेवा कनेक्शन विफल',
  dbPendingTitle: 'डेटाबेस कनेक्शन लंबित है',
  dbAwaitingTablesTitle: 'डेटाबेस तालिकाएँ सत्यापन की प्रतीक्षा में',
  dbErrorTitle: 'डेटाबेस कनेक्शन त्रुटि',
  apiFailedDefaultMsg: 'बैकएंड सेवा से संपर्क नहीं हो सका।',
  dbPendingDefaultMsg:
    'प्रतियोगिताओं को प्रकाशित करने और लाइव पंजीकरण स्वीकार करने के लिए सर्वर में अपने मौजूदा डेटाबेस विवरण जोड़ें।',
  missingTablesPrefix: 'अनुपलब्ध तालिकाएँ:',
  dbQueryErrorDefault: 'डेटाबेस से प्रतियोगिताएँ लोड नहीं हो सकीं।',
  retryConnection: 'पुनः प्रयास करें',
  openAdminSetup: 'प्रबंधक सेटअप खोलें',
  unableToLoadEvents: 'प्रतियोगिताएँ लोड नहीं हो सकीं',
  dbCredsRequired: 'डेटाबेस विवरण आवश्यक हैं',
  noEventsPublished: 'अभी कोई प्रतियोगिता प्रकाशित नहीं हुई है',
  dbCredsInstructions:
    'सर्वर सेटिंग्स में SUPABASE_URL, SUPABASE_ANON_KEY और SUPABASE_SERVICE_ROLE_KEY (या SUPABASE_SECRET_KEY) निर्धारित करें।',
  noEventsDatabase: 'डेटाबेस में वर्तमान में कोई प्रतियोगिता उपलब्ध नहीं है।',
  organisingCommitteeLogin: 'आयोजन समिति लॉगिन',
  regConfirmedBanner: 'पंजीकरण की पुष्टि हो गई:',
  regConfirmedBannerHint:
    'आप "पंजीकरण पास खोजें" विकल्प से कभी भी अपना पंजीकरण पास डाउनलोड कर सकते हैं।',

  step01Label: 'चरण 01 · चार प्रतियोगिता श्रेणियाँ',
  step01Title: 'मेले की प्रतियोगिताएँ देखें',
  quickViewAction: 'त्वरित जानकारी',
  ageCriteriaNotConfigured: 'आयु सीमा निर्धारित नहीं है',

  step02Label: 'चरण 02 · स्वचालित पात्रता जांच',
  step02Title: 'अपने बच्चे की जन्म तिथि दर्ज करें',
  step02DescriptionBeforeBrand:
    'अपने बच्चे की जन्म तिथि दर्ज करें और हमारी प्रणाली आधिकारिक',
  step02DescriptionAfterBrand:
    'आयु मानदंडों के अनुसार स्वतः बताएगी कि बच्चा किस प्रतियोगिता के लिए पात्र है।',
  childDobLabel: 'बच्चे की जन्म तिथि',
  clearDob: 'जन्मतिथि साफ़ करें',
  dobDayLabel: 'दिन',
  dobMonthLabel: 'महीना',
  dobYearLabel: 'वर्ष',
  dobSelectDay: 'दिन चुनें',
  dobSelectMonth: 'महीना चुनें',
  dobSelectYear: 'वर्ष चुनें',
  dobSearchYearPlaceholder: 'वर्ष खोजें...',
  dobNoYearFound: 'कोई वर्ष नहीं मिला',
  dobValidPrompt: 'कृपया सही जन्मतिथि चुनें।',
  calculatedAgeLabel: 'शनिवार, 9 जनवरी 2027 को आयु:',
  eligibleForPrefix: 'पात्रता:',
  eligibleStarPrefix: 'आपका नन्हा सितारा',
  eligibleStarSuffix: 'के लिए पात्र है!',
  noEligibleEventForDob: 'इस जन्म तिथि के लिए कोई पात्र प्रतियोगिता नहीं',
  eligibilityResultHeading: 'पात्रता परिणाम',
  noEventAvailableForDob:
    'इस जन्म तिथि के लिए वर्तमान में कोई प्रतियोगिता उपलब्ध नहीं है।',
  noEventAvailableForDobHint:
    'प्रत्येक प्रतियोगिता के आधिकारिक आयु वर्ग और जन्म तिथि मानदंड देखने के लिए ऊपर दिए गए कार्ड पर "त्वरित जानकारी" देखें।',
  dateLabel: 'तिथि:',
  timeLabel: 'समय:',
  venueLabel: 'स्थान:',
  onwardsSuffix: 'से',
  reportingLabel: 'रिपोर्टिंग समय',
  startsLabel: 'प्रारंभ समय',
  toBeAnnounced: 'शीघ्र घोषित किया जाएगा',
  registrationClosed: 'पंजीकरण बंद है',
  viewDetailsAndRegister: 'विवरण देखें और पंजीकरण करें',
  viewEventDetails: 'प्रतियोगिता विवरण देखें',

  quickViewCloseAria: 'त्वरित जानकारी बंद करें',
  quickViewEventDate: 'प्रतियोगिता तिथि',
  quickViewReportingTime: 'रिपोर्टिंग समय',
  quickViewCompetitionStartTime: 'प्रतियोगिता प्रारंभ समय',
  quickViewStartTime: 'प्रारंभ समय',
  quickViewVenue: 'स्थान',
  quickViewAgeGroupHeading: 'पात्र आयु वर्ग एवं जन्म तिथि मानदंड',
  quickViewDobPrefix: 'जन्म तिथि:',
  quickViewTo: 'से',
  quickViewInclusive: '(दोनों तिथियाँ सम्मिलित)',
  quickViewDescriptionHeading: 'प्रतियोगिता विवरण एवं गतिविधि जानकारी',
  quickViewPerformanceCategoriesHeading: 'प्रस्तुति श्रेणियाँ',
  quickViewPaintingThemesHeading: 'चित्रकला विषय एवं सुझाए गए शीर्षक',
  quickViewPaintingThemesIntro:
    'प्रतिभागी निम्नलिखित छह प्रमुख विषयों में से कोई भी एक शीर्षक चुन सकते हैं।',
  quickViewRulesHeading: 'नियम एवं दिशानिर्देश',
  quickViewRuleSingular: 'नियम',
  quickViewRulePlural: 'नियम',
  quickViewRulesSoon: 'प्रतियोगिता के नियम शीघ्र ही घोषित किए जाएंगे।',
  quickViewInfoNotice:
    'इस प्रतियोगिता में पंजीकरण करने के लिए इस विंडो को बंद करें और चरण 02 में अपने बच्चे की जन्म तिथि दर्ज कर पात्रता की पुष्टि करें।',
  closeBtn: 'बंद करें',

  regModalCloseAria: 'पंजीकरण विंडो बंद करें',
  regVerificationRequiredTitle: 'सत्यापन आवश्यक है',
  regVerificationDefaultMsg:
    'आपके पंजीकरण के सत्यापन की आवश्यकता है। कृपया आयोजन समिति से संपर्क करें।',
  backToEvents: 'प्रतियोगिताओं पर वापस जाएँ',
  regConfirmedTitle: 'पंजीकरण की पुष्टि हो गई',
  regConfirmedIsRegisteredFor: 'का पंजीकरण सफलतापूर्वक हो गया है — प्रतियोगिता:',
  regUniqueIdLabel: 'विशिष्ट पंजीकरण आईडी',
  regParticipantLabel: 'प्रतिभागी',
  regDobLabel: 'जन्म तिथि',
  regParentGuardianLabel: 'अभिभावक / माता-पिता',
  regScheduleLabel: 'तिथि एवं समय',
  downloadPdfReceipt: 'पंजीकरण पास डाउनलोड करें (पीडीएफ)',
  preparingPdf: 'पंजीकरण पास तैयार हो रहा है...',
  regFreeBannerFree: 'पंजीकरण शुल्क: बिल्कुल निःशुल्क',
  regFreeBannerDetailsPrefix:
    'सीमित स्थान (पहले आओ, पहले पाओ के आधार पर) · मौके पर कोई पंजीकरण नहीं होगा · कार्यक्रम के दिन अपना पंजीकरण पास (आईडी:',
  regFreeBannerDetailsSuffix: ') अवश्य साथ लाएँ',
  seatsRemainingText: 'सीटें शेष',
  regAgeCategoriesHeading: 'आयु वर्ग एवं जन्म तिथि सीमाएँ',
  regFormHeading: 'प्रतिभागी पंजीकरण फॉर्म',
  regChildFullNameLabel: 'बच्चे का पूरा नाम',
  regChildFullNamePlaceholder: 'प्रतिभागी का पूरा नाम दर्ज करें',
  regChildDobLabel: 'बच्चे की जन्म तिथि',
  regParentNameLabel: 'माता-पिता / अभिभावक का नाम',
  regParentNamePlaceholder: 'माता-पिता या अभिभावक का पूरा नाम',
  regParentPhoneLabel: 'अभिभावक मोबाइल नंबर',
  regParentPhonePlaceholder: '10 अंकों का भारतीय मोबाइल (6–9 से शुरू)',
  regAddressLabel: 'पता / क्षेत्र',
  regAddressPlaceholder: 'क्षेत्र, उदयपुर',
  cancelBtn: 'रद्द करें',
  submittingBtn: 'जमा हो रहा है...',
  confirmRegistrationBtn: 'पंजीकरण सुनिश्चित करें',
  regClosedBanner:
    'आयोजन समिति द्वारा इस प्रतियोगिता के लिए पंजीकरण वर्तमान में बंद किया गया है।',
  regFullBanner:
    'इस प्रतियोगिता के सभी स्थान भर चुके हैं (पहले आओ, पहले पाओ)।',
  errEventClosed: 'इस प्रतियोगिता के लिए पंजीकरण वर्तमान में बंद हैं।',
  errCapacityFull:
    'इस प्रतियोगिता के सभी स्थान भर चुके हैं (पहले आओ, पहले पाओ)।',
  errDobNotEligible:
    'बच्चे की जन्म तिथि इस प्रतियोगिता के लिए पात्र नहीं है।',
  errEnterDobFirst:
    'पात्रता सत्यापित करने के लिए कृपया बच्चे की जन्म तिथि दर्ज करें।',
  errInvalidMobile:
    'कृपया 6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का वैध भारतीय मोबाइल नंबर दर्ज करें।',
  errMobileRequired: 'कृपया अभिभावक का मोबाइल नंबर दर्ज करें।',
  errMobileLettersOrSymbols:
    'मोबाइल नंबर में केवल अंक दर्ज करें (अक्षर या विशेष चिह्न मान्य नहीं हैं)।',
  errMobileFormattingError:
    'कृपया बीच में बिना स्पेस या हाइफ़न के लगातार 10 अंक दर्ज करें (जैसे 9829012345)।',
  errMobileLength:
    'मोबाइल नंबर ठीक 10 अंकों का (या +91 के बाद 10 अंकों का) होना चाहिए।',
  errMobileStartDigit:
    'अमान्य भारतीय मोबाइल नंबर। यह 6, 7, 8 या 9 से शुरू होना चाहिए।',
  errMobileFakePattern:
    'कृपया अभिभावक का वास्तविक मोबाइल नंबर दर्ज करें (एक जैसे या क्रमिक नकली अंक मान्य नहीं हैं)।',
  mobileFieldHint: 'बिना स्पेस के 10 अंक दर्ज करें (6, 7, 8 या 9 से शुरू)।',
  errUnexpectedResponse:
    'सर्वर से अप्रत्याशित प्रतिक्रिया प्राप्त हुई। कृपया पुनः प्रयास करें।',
  errNetworkRegister:
    'पंजीकरण जमा करते समय नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।',
  errPdfFailedPrefix: 'पंजीकरण सफल रहा, लेकिन पंजीकरण पास पीडीएफ डाउनलोड विफल रहा:',

  ageInvalidDate: 'अमान्य तिथि',
  ageBeforeEventError: 'जन्म तिथि शनिवार, 9 जनवरी 2027 से पहले की होनी चाहिए।',
  ageExceeds21Error:
    'पुष्प बाल मेला 6.0 की बाल प्रतियोगिताओं के लिए प्रतिभागी की आयु 21 वर्ष से अधिक है।',
  ageEnterValidDob: 'कृपया वैध जन्म तिथि दर्ज करें।',
  ageOpenToAll: 'सभी प्रतिभागियों के लिए खुला',
  ageEligiblePrefix: 'पात्र',
  ageDobRangePrefix: 'जन्म तिथि इन सीमाओं के भीतर होनी चाहिए:',
  ageOrJoiner: ' या ',
  ageYearSingular: 'वर्ष',
  ageYearPlural: 'वर्ष',
  ageMonthSingular: 'माह',
  ageMonthPlural: 'माह',

  lookupTitle: 'पंजीकरण पास खोजें एवं डाउनलोड करें',
  lookupCloseAria: 'विंडो बंद करें',
  lookupDescription:
    'अपना पीडीएफ पंजीकरण पास डाउनलोड करने के लिए अपनी प्रतियोगिता-विशिष्ट पंजीकरण आईडी और पंजीकरण के समय दिया गया अभिभावक मोबाइल नंबर दर्ज करें।',
  lookupRegIdLabel: 'पंजीकरण आईडी',
  lookupRegIdPlaceholder: 'अपनी पंजीकरण आईडी दर्ज करें',
  lookupPhoneLabel: 'अभिभावक मोबाइल नंबर',
  lookupPhonePlaceholder: '10 अंकों का भारतीय मोबाइल नंबर',
  lookupSearching: 'खोजा जा रहा है...',
  lookupSubmit: 'पंजीकरण पास खोजें',
  lookupUnexpectedError: 'खोज सेवा से अप्रत्याशित प्रतिक्रिया प्राप्त हुई।',
  lookupNotFoundError: 'पंजीकरण नहीं मिला।',
  lookupNetworkError:
    'अभी पंजीकरण खोजने में असमर्थ। कृपया पुनः प्रयास करें।',

  statusRegistered: 'पंजीकृत',
  statusConfirmed: 'पुष्ट',
  statusCheckedIn: 'प्रवेश पूर्ण',
  statusCancelled: 'रद्द',
  statusPendingReview: 'समीक्षा लंबित',

  footerSummary:
    'शनिवार, 9 जनवरी एवं रविवार, 10 जनवरी 2027 · Shri Devendra Dham, Opposite Celebration Mall, Udaipur',
  footerFindReceipt: 'पंजीकरण पास खोजें',
  footerAdminLogin: 'आयोजन समिति लॉगिन',
  footerContactHeading: 'संपर्क एवं सहायता',
  footerQuickLinksHeading: 'पोर्टल लिंक',
  footerEventScheduleHeading: 'तिथि एवं स्थान',
  footerFreeEntryNote: 'प्रवेश निःशुल्क · निःशुल्क ऑनलाइन पंजीकरण · मौके पर कोई प्रवेश नहीं',

  pdfSubtitle: 'आधिकारिक प्रतिभागी पंजीकरण पास',
  pdfUniqueIdLabel: 'विशिष्ट पंजीकरण आईडी',
  pdfStatusLabel: 'पास स्थिति',
  pdfEventDetailsHeading: 'प्रतियोगिता विवरण',
  pdfEventNameLabel: 'प्रतियोगिता का नाम',
  pdfAgeCategoryLabel: 'आयु वर्ग',
  pdfEventDateLabel: 'प्रतियोगिता तिथि',
  pdfReportingTimeLabel: 'रिपोर्टिंग समय',
  pdfStartTimeLabel: 'प्रारंभ समय',
  pdfVenueLabel: 'स्थान',
  pdfParticipantHeading: 'प्रतिभागी एवं अभिभावक विवरण',
  pdfParticipantNameLabel: 'प्रतिभागी का नाम',
  pdfDobLabel: 'जन्म तिथि',
  pdfAgeOnEventLabel: 'शनिवार, 9 जनवरी 2027 को आयु',
  pdfParentLabel: 'माता-पिता / अभिभावक',
  pdfMobileLabel: 'मोबाइल नंबर',
  pdfAddressLabel: 'पता / क्षेत्र',
  pdfResponsesHeading: 'प्रतियोगिता संबंधी उत्तर',
  pdfRulesHeading: 'प्रतियोगिता के नियम एवं दिशानिर्देश',
  pdfYes: 'हाँ',
  pdfNo: 'नहीं',
  pdfFooterPrefix: 'पंजीकरण तिथि:',
  pdfFooterInstruction: 'कार्यक्रम के दिन यह पंजीकरण पास साथ लाएँ।',
  mandatoryPassInstruction:
    'प्रतिभागियों को कार्यक्रम के दिन अपना पंजीकरण पास साथ लाना अनिवार्य है।',
  pdfMandatoryPassHeading: 'महत्वपूर्ण प्रवेश निर्देश',
  pdfPassBadge: 'पंजीकरण पास',

  adminLoginTitle: 'प्रशासक लॉगिन',
  adminLoginSubtitle:
    'पुष्प बाल मेला 6.0 के पंजीकरण, प्रतियोगिताओं और एक्सेल निर्यात के प्रबंधन के लिए अपने Supabase प्रशासक खाते से लॉगिन करें।',
  adminApiUnreachableTitle: 'बैकएंड एपीआई उपलब्ध नहीं है',
  adminEnvNotConfiguredTitle: 'Supabase पर्यावरण चर कॉन्फ़िगर नहीं हैं',
  adminEmailLabel: 'प्रशासक ईमेल',
  adminEmailPlaceholder: 'committee@example.org',
  adminPasswordLabel: 'पासवर्ड',
  adminPasswordPlaceholder: 'पासवर्ड दर्ज करें',
  adminSignInBtn: 'एडमिन डैशबोर्ड में लॉगिन करें',
  adminSigningInBtn: 'लॉगिन हो रहा है...',
  adminInvalidServerResp: 'सर्वर से अमान्य प्रतिक्रिया प्राप्त हुई।',
  adminLoginFailed: 'लॉगिन विफल रहा।',
  adminReachServerFailed: 'प्रमाणीकरण के लिए सर्वर से संपर्क नहीं हो सका।',
  adminSignedInAs: 'लॉगिन खाता:',
  adminSignOut: 'लॉगआउट करें',
  adminTabOverview: 'अवलोकन एवं आँकड़े',
  adminTabRegistrations: 'पंजीकरण प्रबंधन',
  adminTabEvents: 'प्रतियोगिताएँ एवं नियम',
  adminTabDatabase: 'डेटाबेस सेटअप',
  adminBreadcrumbRoot: 'एडमिन डैशबोर्ड',
  adminTitleOverview: 'पंजीकरण अवलोकन एवं सांख्यिकी',
  adminTitleRegistrations: 'प्रतिभागी पंजीकरण प्रबंधन',
  adminTitleEvents: 'प्रतियोगिताएँ, आयु वर्ग एवं नियम',
  adminTitleDatabase: 'Supabase एकीकरण एवं स्कीमा',
  adminRefreshData: 'डेटा रिफ्रेश करें',
  adminTotalRegistrations: 'कुल पंजीकरण',
  adminActiveWord: 'सक्रिय',
  adminCheckedInWord: 'चेक-इन',
  adminCancelledWord: 'रद्द',
  adminRegistrationsToday: 'आज के पंजीकरण (IST)',
  adminSubmittedToday: 'आज जमा हुए',
  adminEventsStatus: 'प्रतियोगिता स्थिति',
  adminAcceptingEntries: 'ऑनलाइन पंजीकरण खुले हैं',
  adminDayWiseCount: 'दिन-वार संख्या',
  adminPerEventTitle: 'प्रतियोगिता एवं आयु-वर्ग वार संख्या और अलग एक्सेल निर्यात',
  adminDownloadAllEvents: 'सभी प्रतियोगिताएँ डाउनलोड करें',
  adminDownloadXlsx: '.xlsx डाउनलोड करें',
  adminColPrefix: 'कोड उपसर्ग',
  adminColEventCategories: 'प्रतियोगिता एवं आयु वर्ग',
  adminColEventDate: 'प्रतियोगिता तिथि',
  adminColStatus: 'स्थिति',
  adminColActiveCount: 'सक्रिय संख्या',
  adminColExcelExport: 'एक्सेल निर्यात',
  adminStatusOpen: 'खुला',
  adminStatusDisabled: 'बंद',
  adminStatusEnabled: 'सक्रिय',
  adminLatestRegistrations: 'नवीनतम पंजीकरण',
  adminViewAll: 'सभी देखें',
  adminNoRegistrationsYet: 'अभी तक कोई प्रतिभागी पंजीकरण दर्ज नहीं हुआ है।',
  adminColRegId: 'पंजीकरण आईडी',
  adminColParticipant: 'प्रतिभागी',
  adminColEvent: 'प्रतियोगिता',
  adminColCategory: 'वर्ग',
  adminColMobile: 'मोबाइल',
  adminColRegisteredIst: 'पंजीकरण तिथि (IST)',
  adminSearchPlaceholder: 'आईडी, बच्चा, अभिभावक या मोबाइल खोजें...',
  adminAllEvents: 'सभी प्रतियोगिताएँ',
  adminAllCategories: 'सभी आयु वर्ग',
  adminAllEventDates: 'सभी कार्यक्रम तिथियाँ',
  adminAllStatuses: 'सभी स्थितियाँ',
  adminFilterRegDate: 'पंजीकरण तिथि:',
  adminClearFilters: 'फ़िल्टर हटाएँ',
  adminFilteredSuffix: '(फ़िल्टर किया गया)',
  adminFlaggedTitle: 'एडमिन समीक्षा के लिए चिह्नित पंजीकरण',
  adminFlaggedDesc:
    'इन पंजीकरणों में बच्चे और अभिभावक का नाम पहले से मौजूद प्रतिभागी से मेल खाता है, लेकिन मोबाइल नंबर और पता अलग है। कृपया नीचे समीक्षा कर स्वीकृत या अस्वीकृत करें।',
  adminParentPrefix: 'अभिभावक:',
  adminSubmittedMobile: 'दर्ज मोबाइल:',
  adminAddressShort: 'पता:',
  adminMatchesExistingIds: 'मिलती-जुलती मौजूदा आईडी:',
  adminApprove: 'स्वीकृत करें',
  adminReject: 'अस्वीकृत करें',
  adminHistDupTitle: 'ऐतिहासिक डुप्लिकेट प्रविष्टियाँ मिलीं',
  adminHistDupDesc:
    'ये रिकॉर्ड समिति समीक्षा के लिए सुरक्षित रखे गए हैं। सभी प्रतियोगिताओं में नए डुप्लिकेट पंजीकरण सख्ती से अवरुद्ध हैं।',
  adminDismiss: 'बंद करें',
  adminShowingCountBefore: 'दिखा रहे हैं',
  adminShowingCountMiddle: 'कुल',
  adminShowingCountAfter: 'पंजीकरण में से',
  adminSelectedSuffix: 'चयनित',
  adminDeleteSelected: 'चयनित हटाएँ',
  adminConfirmDeleteBtn: 'हटाने की पुष्टि करें',
  adminDeletingBtn: 'हटाया जा रहा है...',
  adminCleanUpDemo: 'डेमो पंजीकरण साफ़ करें',
  adminConfirmDemoCleanup: 'डेमो सफाई की पुष्टि करें',
  adminCleaningBtn: 'साफ़ हो रहा है...',
  adminNoRegMatchFilters: 'वर्तमान खोज और फ़िल्टर से कोई पंजीकरण मेल नहीं खाता।',
  adminColChildName: 'बच्चे का नाम',
  adminColDob: 'जन्म तिथि',
  adminColParentGuardian: 'माता-पिता / अभिभावक',
  adminColAddressLocality: 'पता / क्षेत्र',
  adminColEventName: 'प्रतियोगिता का नाम',
  adminColAgeCategory: 'आयु वर्ग',
  adminColRegDate: 'पंजीकरण तिथि',
  adminColActions: 'कार्रवाई',
  adminNotProvided: 'उपलब्ध नहीं',
  adminPdfBtn: 'पीडीएफ',
  adminEditBtn: 'संपादित करें',
  adminDeleteBtn: 'हटाएँ',
  adminConfirmShort: 'पुष्टि करें',
  adminNoShort: 'नहीं',

  adminEventsTitle: 'प्रतियोगिताएँ, आयु वर्ग, नियम एवं प्रश्न',
  adminEventsSubtitle:
    'प्रत्येक प्रतियोगिता के लिए पंजीकरण चालू/बंद करें, जन्म तिथि सीमाएँ संपादित करें, नियम व प्रश्न बदलें और अलग एक्सेल शीट निर्यात करें।',
  adminColDateTime: 'तिथि एवं समय',
  adminColRegCount: 'पंजीकरण संख्या',
  adminColManage: 'प्रबंधन',
  adminAgeCategorySingular: 'आयु वर्ग',
  adminAgeCategoryPlural: 'आयु वर्ग',
  adminQuestionSingular: 'प्रश्न',
  adminQuestionPlural: 'प्रश्न',
  adminAgeGroupsBtn: 'आयु वर्ग',
  adminRulesBtn: 'नियम',
  adminQuestionsBtn: 'प्रश्न',
  adminExcelBtn: 'एक्सेल',
  adminEditEventTitle: 'प्रतियोगिता विवरण संपादित करें',
  adminFieldEventName: 'प्रतियोगिता का नाम',
  adminFieldSubtitleDesc: 'उपशीर्षक / विवरण',
  adminFieldEventDate: 'प्रतियोगिता तिथि',
  adminFieldIdPrefix: 'आईडी उपसर्ग',
  adminFieldReportingTime: 'रिपोर्टिंग समय (HH:MM:SS)',
  adminFieldStartTime: 'प्रारंभ समय (HH:MM:SS)',
  adminFieldVenue: 'स्थान',
  adminSaving: 'सहेजा जा रहा है...',
  adminSaveChanges: 'परिवर्तन सहेजें',
  adminRulesModalTitlePrefix: 'प्रतियोगिता नियम एवं दिशानिर्देश',
  adminConfiguredRules: 'निर्धारित नियम',
  adminRulesOrderNote: 'पंजीकरण से पहले इसी क्रम में दिखाए जाते हैं',
  adminNoRulesConfigured: 'अभी तक कोई नियम निर्धारित नहीं है —',
  adminEditRuleNumberPrefix: 'नियम संपादित करें #',
  adminAddNewRule: 'नया नियम जोड़ें',
  adminRulePlaceholder: 'नियम या दिशानिर्देश लिखें (नई पंक्तियाँ सुरक्षित रहेंगी)...',
  adminCancelEdit: 'संपादन रद्द करें',
  adminUpdateRule: 'नियम अपडेट करें',
  adminAddRule: 'नियम जोड़ें',
  adminAgeCatModalTitlePrefix: 'आयु वर्ग',
  adminEditAgeCategory: 'आयु वर्ग संपादित करें',
  adminAddAgeCategory: 'आयु वर्ग जोड़ें',
  adminCodeLabel: 'कोड (जैसे JUNIOR)',
  adminLabelLabel: 'नाम (जैसे 8–10 वर्ष)',
  adminDobStartLabel: 'जन्म तिथि प्रारंभ',
  adminDobEndLabel: 'जन्म तिथि अंतिम',
  adminSaveAgeCategory: 'आयु वर्ग सहेजें',
  adminQuestionsModalTitlePrefix: 'प्रश्न —',
  adminConfiguredQuestions: 'निर्धारित प्रश्न',
  adminNoQuestionsYet: 'इस प्रतियोगिता के लिए अभी तक कोई कस्टम प्रश्न नहीं जोड़ा गया है।',
  adminAddNewQuestion: 'नया प्रश्न जोड़ें',
  adminEditQuestion: 'प्रश्न संपादित करें',
  adminQuestionLabelField: 'प्रश्न शीर्षक',
  adminQuestionLabelPlaceholder: 'अभिभावकों के लिए प्रश्न दर्ज करें',
  adminFieldTypeLabel: 'फ़ील्ड प्रकार',
  adminSortOrderLabel: 'क्रम संख्या',
  adminOptionsLabel: 'ड्रॉपडाउन विकल्प (कॉमा से अलग करें)',
  adminOptionsPlaceholder: 'विकल्प A, विकल्प B, विकल्प C',
  adminRequiredCheckbox: 'अनिवार्य',
  adminActiveCheckbox: 'सक्रिय',
  adminSaveQuestion: 'प्रश्न सहेजें',
  adminDeleteQuestionConfirm: 'क्या आप इस कस्टम प्रश्न को हटाना चाहते हैं?',
  adminDeleteAgeCatConfirm: 'क्या आप इस आयु वर्ग को हटाना चाहते हैं?',

  adminManageRegTitle: 'पंजीकरण प्रबंधित करें',
  adminEventPrefixLabel: 'प्रतियोगिता:',
  adminRegisteredLabel: 'पंजीकरण समय:',
  adminStatusLabel: 'स्थिति',
  adminParentMobileLabel: 'अभिभावक मोबाइल',
  adminEventResponsesHeading: 'प्रतियोगिता संबंधी उत्तर',
  adminUploadedDocLabel: 'अपलोड की गई फ़ाइल / दस्तावेज़',
  adminOpenSignedFile: 'दस्तावेज़ खोलें (2 मिनट)',
  adminViewAttachment: 'दस्तावेज़ देखें',
  adminGeneratingLink: 'लिंक बन रहा है...',
  adminDeleteRegistration: 'पंजीकरण हटाएँ',

  adminDbConnectedTitle: 'मौजूदा Supabase तालिकाएँ जुड़ी हुई हैं',
  adminDbConnectedSubtitle:
    'बिना किसी तालिका को बदले या हटाए आपके मौजूदा डेटाबेस स्कीमा से सीधे जुड़ा हुआ है।',
  adminDbReady: 'तैयार',
  adminDbMissing: 'अनुपलब्ध',
  adminDbConnectedShort: 'जुड़ा हुआ',
  adminDbOptionalMissing: 'वैकल्पिक — इंस्टॉल करने के लिए नीचे दिया गया SQL चलाएँ',
  adminSqlTitle: 'वैकल्पिक गैर-विनाशकारी SQL संवर्धन',
  adminSqlSubtitle:
    'केवल सुरक्षित CREATE TABLE IF NOT EXISTS कथन। यह कभी मौजूदा डेटा नहीं हटाता।',
  adminSqlEnhancementDesc:
    'यह event_rules तालिका, निजी स्टोरेज बकेट और सुरक्षित क्लीनअप फ़ंक्शन जोड़ता है।',
  adminCopySql: 'SQL कॉपी करें',
  adminCopySqlScript: 'SQL स्क्रिप्ट कॉपी करें',
  adminCopied: 'कॉपी हो गया',
  adminOpenWord: 'खुले',
  adminClosedWord: 'बंद',
  adminViewAllRegistrations: 'सभी पंजीकरण देखें',
  adminFieldTypeText: 'संक्षिप्त उत्तर',
  adminFieldTypeTextarea: 'विस्तृत उत्तर',
  adminFieldTypeSelect: 'ड्रॉपडाउन विकल्प',
  adminFieldTypeNumber: 'संख्या',
  adminFieldTypeCheckbox: 'चेकबॉक्स पुष्टि',
  adminDay1Option: 'दिन 1 – शनिवार, 9 जनवरी 2027',
  adminDay2Option: 'दिन 2 – रविवार, 10 जनवरी 2027',
  adminPublicVisitorsSee: 'सार्वजनिक आगंतुकों को अभी यह दिखाई देता है:',
  adminKeyLabel: 'कुंजी:',
  adminTypeLabel: 'प्रकार:',
  adminHiddenLabel: 'छिपा हुआ',
  adminUpdateQuestion: 'प्रश्न अपडेट करें',
  adminAddQuestion: 'प्रश्न जोड़ें',
  adminDobShort: 'जन्म तिथि:',
  adminMobileShort: 'मोबाइल:',
  adminParentShort: 'अभिभावक:',
  adminEventShort: 'प्रतियोगिता:',
  adminDownloadPdfTooltip: 'पंजीकरण पास डाउनलोड करें (पीडीएफ)',
  adminDeleteRegTooltip: 'पंजीकरण हटाएँ',
  adminEditEventTooltip: 'प्रतियोगिता विवरण संपादित करें',
  adminMoveRuleUpTooltip: 'नियम ऊपर ले जाएँ',
  adminMoveRuleDownTooltip: 'नियम नीचे ले जाएँ',
  adminEditRuleTooltip: 'नियम संपादित करें',
  adminDeleteRuleTooltip: 'नियम हटाएँ',
  adminOptionalTag: '(वैकल्पिक)',
  adminAgeMismatchTitle: 'प्रशासक समीक्षा आवश्यक: वन मिनट आयु वर्ग नाम बनाम जन्म तिथि सीमा',
  adminAgeMismatchDesc:
    'वन मिनट परफॉर्मेंस प्रतियोगिता की जन्म तिथि सीमा 10 जन 2019 – 9 जन 2021 (शनिवार, 9 जन 2027 को लगभग 6–8 वर्ष) है, जबकि फैंसी ड्रेस (10 जन 2021 – 9 जन 2024) से टकराव रोकने के कारण वर्ग नाम अभी "5 से 8 वर्ष" लिखा है। आवश्यकतानुसार नीचे से समीक्षा या सुधार करें।',
  adminDeletedPrefix: 'हटाया गया:',
  adminParticipantCleanupSuffix: 'तथा असंबद्ध प्रतिभागी रिकॉर्ड भी साफ़ किया गया।',
  adminApprovedPrefix: 'चिह्नित पंजीकरण स्वीकृत किया गया:',
  adminRejectedPrefix: 'चिह्नित पंजीकरण रद्द किया गया:',
  adminBulkCleanedBefore: 'हटाए गए पंजीकरण:',
  adminBulkCleanedMiddle: 'तथा साफ़ किए गए असंबद्ध प्रतिभागी रिकॉर्ड:',
  adminBulkCleanedAfter: '।',
  adminDeleteFailed: 'पंजीकरण हटाने में विफल।',
  adminReviewUpdateFailed: 'समीक्षा स्थिति अपडेट करने में विफल।',
  adminBulkCleanupFailed: 'सामूहिक सफाई विफल रही।',
  adminNetworkActionError: 'प्रशासकीय कार्य करते समय नेटवर्क त्रुटि हुई।',
};

const EXACT_SERVER_MESSAGES_HI: Record<string, string> = {
  'Participant already registered. Each participant can register for only one event in Pushp Baal Mela 6.0.':
    'यह प्रतिभागी पहले से पंजीकृत है। पुष्प बाल मेला 6.0 में प्रत्येक प्रतिभागी केवल एक ही प्रतियोगिता के लिए पंजीकरण कर सकता है।',
  'This participant is already registered for Pushp Baal Mela 6.0. Each child is permitted to participate in only one event.':
    'यह प्रतिभागी पुष्प बाल मेला 6.0 में पहले से पंजीकृत है। प्रत्येक बच्चा केवल एक ही प्रतियोगिता में भाग ले सकता है।',
  'Your registration requires verification. Please contact the organising committee.':
    'आपके पंजीकरण के सत्यापन की आवश्यकता है। कृपया आयोजन समिति से संपर्क करें।',
  'Registrations for this event are currently closed.':
    'इस प्रतियोगिता के लिए पंजीकरण वर्तमान में बंद हैं।',
  'All seats for this event have been filled (First Come, First Served).':
    'इस प्रतियोगिता के सभी स्थान भर चुके हैं (पहले आओ, पहले पाओ)।',
  'Selected event was not found.': 'चयनित प्रतियोगिता नहीं मिली।',
  'Selected event does not exist.': 'चयनित प्रतियोगिता उपलब्ध नहीं है।',
  'Invalid event selected.': 'अमान्य प्रतियोगिता चयनित की गई है।',
  'Event not found.': 'प्रतियोगिता नहीं मिली।',
  'No registration matched that Registration Code and Mobile Number.':
    'उस पंजीकरण आईडी और मोबाइल नंबर से कोई पंजीकरण नहीं मिला।',
  'No registration found with that ID and mobile number.':
    'उस पंजीकरण आईडी और मोबाइल नंबर से कोई पंजीकरण नहीं मिला।',
  'Participant record not found.': 'प्रतिभागी का रिकॉर्ड नहीं मिला।',
  'Registration not found.': 'पंजीकरण नहीं मिला।',
  'Registration Code and Mobile Number are required.':
    'पंजीकरण आईडी और मोबाइल नंबर आवश्यक हैं।',
  'Please enter both a valid Registration ID and parent mobile number.':
    'कृपया मान्य पंजीकरण आईडी और अभिभावक का मोबाइल नंबर दोनों दर्ज करें।',
  'Please enter the child’s full name.': 'कृपया बच्चे का पूरा नाम दर्ज करें।',
  'Please provide a valid date of birth.': 'कृपया मान्य जन्म तिथि दर्ज करें।',
  'Invalid date of birth.': 'अमान्य जन्म तिथि।',
  'Invalid child date of birth.': 'बच्चे की जन्म तिथि अमान्य है।',
  'Please enter the parent or guardian’s full name.':
    'कृपया माता-पिता या अभिभावक का पूरा नाम दर्ज करें।',
  'Participant name, date of birth, parent name, and mobile number are required.':
    'प्रतिभागी का नाम, जन्म तिथि, अभिभावक का नाम और मोबाइल नंबर आवश्यक हैं।',
  'Please enter a valid mobile number (at least 10 digits).':
    HI_TRANSLATIONS.errInvalidMobile,
  'Please enter a valid 10-digit mobile number.': HI_TRANSLATIONS.errInvalidMobile,
  'Please enter a valid 10-digit parent mobile number.': HI_TRANSLATIONS.errInvalidMobile,
  'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.':
    HI_TRANSLATIONS.errInvalidMobile,
  [EN_TRANSLATIONS.errMobileRequired]: HI_TRANSLATIONS.errMobileRequired,
  [EN_TRANSLATIONS.errMobileLettersOrSymbols]:
    HI_TRANSLATIONS.errMobileLettersOrSymbols,
  [EN_TRANSLATIONS.errMobileFormattingError]:
    HI_TRANSLATIONS.errMobileFormattingError,
  [EN_TRANSLATIONS.errMobileLength]: HI_TRANSLATIONS.errMobileLength,
  [EN_TRANSLATIONS.errMobileStartDigit]: HI_TRANSLATIONS.errMobileStartDigit,
  [EN_TRANSLATIONS.errMobileFakePattern]: HI_TRANSLATIONS.errMobileFakePattern,
  'A registration record with these details already exists.':
    'इन विवरणों के साथ एक पंजीकरण रिकॉर्ड पहले से मौजूद है।',
  'Unauthorized. Please sign in with the administrator account.':
    'अनधिकृत पहुँच। कृपया प्रशासक खाते से लॉगिन करें।',
  'Administrator email and password are required.':
    'प्रशासक ईमेल और पासवर्ड आवश्यक हैं।',
  'Invalid administrator credentials.': 'अमान्य प्रशासक लॉगिन विवरण।',
  'This account is not authorized for the administrator portal.':
    'यह खाता प्रशासक पोर्टल के लिए अधिकृत नहीं है।',
  'Failed to fetch attachment URL.': 'दस्तावेज़ लिंक प्राप्त करने में विफल।',
  'No attachment found for this registration.':
    'इस पंजीकरण के लिए कोई दस्तावेज़ नहीं मिला।',
  'Failed to save changes.': 'परिवर्तन सहेजने में विफल।',
  'Failed to delete registration.': 'पंजीकरण हटाने में विफल।',
  'Failed to load admin dashboard.': 'एडमिन डैशबोर्ड लोड करने में विफल।',
  'Excel export failed.': 'एक्सेल निर्यात विफल रहा।',
  'Registration submission failed.': 'पंजीकरण जमा करने में विफल।',
  'Invalid login credentials': 'अमान्य लॉगिन विवरण (ईमेल या पासवर्ड गलत है)।',
};

export function localizeServerMessage(
  msg: string | null | undefined,
  lang: AppLanguage
): string {
  if (!msg) return '';
  if (lang === 'en') return msg;
  const trimmed = msg.trim();
  if (EXACT_SERVER_MESSAGES_HI[trimmed]) {
    return EXACT_SERVER_MESSAGES_HI[trimmed];
  }
  if (trimmed === EN_TRANSLATIONS.ageBeforeEventError) {
    return HI_TRANSLATIONS.ageBeforeEventError;
  }
  if (trimmed === EN_TRANSLATIONS.ageExceeds21Error) {
    return HI_TRANSLATIONS.ageExceeds21Error;
  }
  if (trimmed.startsWith('DOB must fall within ')) {
    return `${HI_TRANSLATIONS.ageDobRangePrefix} ${trimmed.slice('DOB must fall within '.length)}`;
  }
  const closedMatch = trimmed.match(
    /^Registrations for "(.+)" are currently closed by the organising committee\.$/
  );
  if (closedMatch) {
    return 'आयोजन समिति द्वारा इस प्रतियोगिता के लिए पंजीकरण वर्तमान में बंद किया गया है।';
  }
  const fullMatch = trimmed.match(
    /^All (\d+) seats for "(.+)" have been filled \(First Come, First Served\)\.$/
  );
  if (fullMatch) {
    return `इस प्रतियोगिता के सभी ${fullMatch[1]} स्थान भर चुके हैं (पहले आओ, पहले पाओ)।`;
  }
  const dobMatch = trimmed.match(
    /^Participant DOB \(([^)]+)\) does not fall within the eligible date range for "(.+)"\.$/
  );
  if (dobMatch) {
    return `प्रतिभागी की जन्म तिथि (${dobMatch[1]}) इस प्रतियोगिता की पात्र तिथि सीमा के अंतर्गत नहीं आती है।`;
  }
  if (trimmed.includes('already registered')) {
    return EXACT_SERVER_MESSAGES_HI[
      'This participant is already registered for Pushp Baal Mela 6.0. Each child is permitted to participate in only one event.'
    ];
  }
  if (trimmed.includes('requires verification')) {
    return EXACT_SERVER_MESSAGES_HI[
      'Your registration requires verification. Please contact the organising committee.'
    ];
  }
  return msg;
}
