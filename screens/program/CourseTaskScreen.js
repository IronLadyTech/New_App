import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LepGraduationStoryForm from '../../components/program/LepGraduationStoryForm';
import QuizView from '../../components/program/QuizView';
import { QUIZ_FOR_TASK } from '../../constants/lepQuizzes';
import { learnerBhagText } from '../../utils/programAccess';
import { practiceKey } from '../../constants/practice';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { openLink } from '../../utils/openLink';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IL_FONTS } from '../../constants/ironLadyBrand';
import ILText from '../../components/il/ILText';
import { G, af } from '../../constants/guestTheme';
import { LIQUID_TAB_PAD } from '../../components/il/LiquidTabBar';
import Pressable from '../../components/il/Press';
import { GuestBackBar } from '../guest/GuestBits';
import { Page, RedCta, WhiteCard } from '../lep/LepBits';
import {
  COURSE_LABEL,
  coursePhase,
  courseTask,
  nextCourseTask,
  prevCourseTask,
} from '../../constants/programCourseSlice';
import { phaseLockLabel } from '../../utils/phaseUnlock';
import { lepFlowContextFromBatch } from '../../utils/lepFlowGates';
import { isLepEnrolled } from '../../utils/lepState';
import { PROGRAMS, TASK_TYPES } from '../../constants/programs';
import { useAuth } from '../../context/AuthContext';
import { useCourseDemo } from '../../context/CourseDemoContext';
import { usePrograms } from '../../context/ProgramsContext';
import { useLepNav } from '../lep/useLepNav';
import { useLearnerCmsBatch } from '../../hooks/useLearnerCmsBatch';
import { useLepRitualsUnlocked } from '../../hooks/useLepRitualsUnlocked';
import { isLepRitualsCourseTask } from '../../utils/lepRitualsUnlock';
import {
  isInAppDocument,
  documentPathKey,
  pdfBasenameDedupeKey,
} from '../../utils/taskDocumentUri';
import { materialTitleKey, mergeCmsIntoTask } from '../../utils/mergeTaskMaterials';
import { warmPdfUrl } from '../../utils/pdfWarm';
import { getTaskReadingAck, setTaskReadingAck } from '../../utils/taskReadingAck';
import { remoteUrlIsPdf } from '../../utils/fetchTaskPdfBase64';
import BrandVideoTeleprompter, {
  BRAND_SCRIPT_TASK_ID,
  TELEPROMPTER_TASK_IDS,
} from '../../components/program/BrandVideoTeleprompter';
import BrandVideoRecordPanel, { BrandVideoAboutBox, BrandVideoSessionBox } from '../../components/program/BrandVideoRecordPanel';
import { RESUME_BRIDGE_COPY } from '../../constants/bmPracticeBridgeCopy';
import { BM_RESUME_SAMPLE_TASK_ID, bmSessionCopy, bmTaskGuide } from '../../constants/bmTaskFlow';
import {
  bmAnswers,
  bmFormSteps,
  bmMissing,
  composeBmText,
  earlierBmWork,
  parseBmText,
  savedBmForm,
} from '../../utils/bmTaskForms';
import { BmEarlierWork, BmLinkField, BmStepForm, BmVideoTask } from '../../components/program/BmTaskParts';
import EditableTemplateForm, {
  isGenericTemplateComplete,
} from '../../components/program/EditableTemplateForm';
import {
  getSubmitLabel,
  initialFormForTemplate,
  isTemplateComplete,
  missingPromisesAgreementFields,
  TEMPLATE_IDS,
} from '../../constants/formTemplates';
import { uploadFile } from '../../services/storage';
import { updateUserProfile } from '../../services/firestore';
import { saveWelcomeProfileFields } from '../../services/functions';
import PracticeVideo from '../../components/program/PracticeVideo';
import { getVideoPoster } from '../../constants/preworkThumbs';
import { batchRecordingUrl, resolveTaskVideoUrl } from '../../utils/resolveVideoUrl';
import { fetchPublishedCmsForTask } from '../../services/cms';
import {
  discardUploadedFile,
  pickTaskDocument,
  pickTaskDocuments,
  pickTaskPhoto,
  DECK_DOCUMENT_TYPES,
  pickTaskVideo,
  uploadTaskSubmission,
} from '../../services/taskUploads';
import { navigateTaskDocument } from '../../utils/navigateTaskDocument';
import {
  revealFocusedInput,
  taskKeyboardAvoidingProps,
  taskScrollBottomPad,
  taskScrollKeyboardProps,
} from '../../utils/taskScreenKeyboard';
import UploadProgressButton from '../../components/program/UploadProgressButton';
import Reanimated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { removeSubmissionFile } from '../../services/programs';
import { showAlert } from '../../utils/showAlert';
import LEP_TASK_SCHEDULE from '../../constants/lepTaskSchedule.json';
import {
  TASK_MATERIALS_LOAD_FAILED,
  TASK_SAVE_FAILED,
} from '../../utils/learnerBatchDisplay';
import { todayIsoIST } from '../../utils/lepDailyPractice';
import { isProgramTaskDone, isSentBack } from '../../utils/taskDone';
import {
  isImageSubmissionFile,
  normalizeSubmissionFiles,
  submissionFileLabel,
} from '../../utils/taskSubmissionFiles';
import { lepTaskCategoryLabel, lepTaskInsideSteps, lepTaskPurpose, lepTaskWatchLabel } from '../../utils/lepTaskInsideCopy';
import LepTaskInsightFlipCard from '../../components/program/LepTaskInsightFlipCard';
import NsdcRegistrationFlipCard from '../../components/program/NsdcRegistrationFlipCard';
import { resolveLepDay1Iso, resolveLepEnrolledCohortPhase } from '../../utils/lepEnrolledCohortPhase';
import LepAssignmentBriefCard from '../../components/program/LepAssignmentBriefCard';
import LepChallengeSummaryForm from '../../components/program/LepChallengeSummaryForm';
import {
  isLepChallengeSummaryText,
  lepChallengeByTaskId,
  lepChallengeOpenState,
  lepChallengeState,
} from '../../utils/lepChallenges';
import { useLepChallengeLog } from '../../hooks/useLepChallengeLog';
import { lepAssignmentBrief } from '../../constants/lepAssignmentCopy';
import AlumniPracticeNote from '../../components/lep/AlumniPracticeNote';
import FeedbackFormView from '../../components/program/FeedbackFormView';
import { prefetchTaskPdf } from '../../utils/fetchTaskPdfBase64';
import {
  alumniFlipGainFallback,
  alumniSubmitCta,
  alumniTaskSubtitle,
} from '../../utils/lepAlumniTaskCopy';

/** The sheet's "After" line for an LEP task (LEP-Messages-Complete-v6 → Task notifications). */
const LEP_AFTER_COPY = Object.fromEntries(LEP_TASK_SCHEDULE.tasks.map((t) => [t.id, t.after]));

/** Map journey UI state → LMS submitProgramTask fields. */
function lmsFieldsForJourneyTask(task, { text, link, form, checked, uploaded, programId }) {
  const type = task?.type;
  if (type === TASK_TYPES.WATCH_ONLY) {
    return { watchCompleted: true, watchProgress: 1 };
  }
  if (type === TASK_TYPES.CHECKLIST) {
    return { checkedItems: checked };
  }
  if (type === TASK_TYPES.EDITABLE_TEMPLATE) {
    // The web LMS reads `templateData`, so every 100BM form is saved there as well. (ERRC here is
    // the old handbook form: the web has no such table.)
    if (programId !== PROGRAMS.BM100 || !task.templateId || task.templateId === TEMPLATE_IDS.ERRC) return { form };
    const templateId = task.templateId === TEMPLATE_IDS.ERRC_GRID ? TEMPLATE_IDS.ERRC : task.templateId;
    return {
      form,
      templateData: Array.isArray(form?.rows) ? { templateId, rows: form.rows } : { templateId, fields: form || {} },
    };
  }
  if (type === TASK_TYPES.LINK || type === TASK_TYPES.RECURRING_POST) {
    return { linkValue: String(link || '').trim() };
  }
  if (type === TASK_TYPES.TEXT) {
    return { textValue: String(text || '').trim() };
  }
  if (type === TASK_TYPES.FILE_UPLOAD || type === TASK_TYPES.VIDEO_RECORD) {
    return uploaded || { note: 'Completed in app' };
  }
  return { note: 'Completed in app' };
}

/** VIA report + photos, graduation deck + report — each upload stays on the task (not a replace). */
function isMultiFileUploadTask(task) {
  return (
    task?.type === TASK_TYPES.FILE_UPLOAD &&
    (task?.id === 'lep-via-survey' || task?.id === 'lep-day8-preparation')
  );
}

const BM_RESUME_TASK_ID = 'bm100-onb-resume';
const BM_RESUME_STEPS = [
  'Watch the resume session above.',
  'Open the resume sample below and use it as your format.',
  'Draft your own resume, under 2 pages. Then tap Choose file, upload it and submit.',
];
const PHOTO_UPLOAD_TASK_IDS = new Set(['lep-photo-day1']);

function isPhotoUploadTask(task) {
  return task?.type === TASK_TYPES.FILE_UPLOAD && PHOTO_UPLOAD_TASK_IDS.has(task?.id);
}

function PickCard({ icon, title, sub, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title ? `${title}. ${sub || ''}` : 'Open'}
      style={{
        marginTop: 10,
        borderRadius: 18,
        padding: 16,
        minHeight: 44,
        backgroundColor: G.white,
        borderWidth: 1,
        borderColor: G.line,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: G.pink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name={icon} size={22} color={G.cta} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <ILText role="label" color={G.ink}>
          {title}
        </ILText>
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 3, fontSize: 12 }}>
          {sub}
        </ILText>
      </View>
      <MaterialIcons name="chevron-right" size={18} color={G.meta} />
    </Pressable>
  );
}

function openTaskFile(url, navigation, title, options = {}) {
  openLink(url, { navigation, title, ...options });
}

/**
 * Her own uploaded file: check it is still in Storage first. A file deleted from Storage
 * (storage clean-up, replaced upload) otherwise opened the browser on a bare
 * "403 Permission denied" page.
 */
async function openSubmittedFile(url, navigation, title, options = {}) {
  if (/firebasestorage\.googleapis\.com/.test(String(url || ''))) {
    try {
      const res = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-0' } });
      if (res.status === 403 || res.status === 404) {
        Alert.alert(
          'File not available',
          'This file is no longer stored. Please upload it again.'
        );
        return;
      }
    } catch {
      // Offline or slow network: try to open it as before.
    }
  }
  openTaskFile(url, navigation, title, options);
}

function fileKind(url, cmsType) {
  const type = String(cmsType || '').toLowerCase();
  if (type === 'image') return { icon: 'image', sub: 'Open image' };
  if (type === 'pdf') return { icon: 'picture-as-pdf', sub: 'Open document' };
  if (type === 'video') return { icon: 'play-circle-outline', sub: 'Open video' };
  const lower = String(url || '').toLowerCase();
  if (lower.includes('.pdf') || lower.includes('pdf')) return { icon: 'picture-as-pdf', sub: 'Open document' };
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) return { icon: 'description', sub: 'Open template' };
  if (/\.(png|jpe?g|gif|webp)(\?|$)/i.test(lower)) return { icon: 'image', sub: 'Open image' };
  if (/^https?:\/\//i.test(lower)) return { icon: 'language', sub: 'Open in browser' };
  return { icon: 'open-in-new', sub: 'Open file' };
}

function TaskNavButtons({ prev, next, onPrev, onNext, marginTop = 0 }) {
  return (
    <View style={{ marginTop, gap: 10 }}>
      {prev ? (
        <Pressable
          onPress={onPrev}
          accessibilityRole="button"
          style={{
            borderRadius: 16,
            paddingVertical: 12,
            paddingHorizontal: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: G.line,
            backgroundColor: G.white,
          }}
        >
          <ILText role="eyebrow" color={G.meta} style={[af, { fontSize: 10, textAlign: 'center' }]}>
            Previous task
          </ILText>
          <ILText role="label" color={G.ink} style={{ marginTop: 4, textAlign: 'center', lineHeight: 20 }}>
            {prev.title}
          </ILText>
        </Pressable>
      ) : null}
      <RedCta
        label={next ? 'Next task' : 'Back to this phase'}
        subtitle={next?.title}
        onPress={onNext}
      />
    </View>
  );
}

function openTaskDocument(navigation, item, ack = {}) {
  const params = {
    url: item.url,
    label: item.title,
    pages: item.pages,
    allowDownload: item.allowDownload === true,
    cmsType: item.cmsType,
    mimeType: item.mimeType,
    ...(ack.ackProgramId ? ack : {}),
  };
  navigateTaskDocument(navigation, params);
}

function TaskFiles({
  task,
  taskId,
  skipReadingDocument = false,
  ackProgramId,
  ackTaskId,
  sectionTitle,
  sectionHint,
}) {
  const navigation = useNavigation();
  const nav = useLepNav();
  const items = [];
  const seenPaths = new Set();
  const seenPdfNames = new Set();
  const seenTitles = new Set();
  const add = (item, fallback) => {
    if (!item?.url) return;
    const pathKey = documentPathKey(item.url);
    const pdfKey = pdfBasenameDedupeKey(item.url);
    const titleKey = materialTitleKey(item.label || item.title);
    if (seenPaths.has(pathKey)) return;
    if (pdfKey && seenPdfNames.has(pdfKey)) return;
    if (titleKey && seenTitles.has(titleKey)) return;
    seenPaths.add(pathKey);
    if (pdfKey) seenPdfNames.add(pdfKey);
    if (titleKey) seenTitles.add(titleKey);
    const kind = fileKind(item.url, item.cmsType);
      const cmsType = item.cmsType || item.type;
      const inApp = isInAppDocument(item.url, { cmsType, mimeType: item.mimeType });
      items.push({
      url: item.url,
      title: item.label || item.title,
      pages: item.pages,
      allowDownload: item.allowDownload,
      cmsType,
      mimeType: item.mimeType,
      icon: item.icon || kind.icon,
      sub:
        item.sub ||
        item.openLabel ||
        fallback ||
        (inApp ? 'Read in app' : kind.sub),
    });
  };

  if (task.readingDocument && !skipReadingDocument) {
    const pages = task.readingDocument.pages;
    add(
      {
        ...task.readingDocument,
        allowDownload: task.readingDocument.allowDownload,
      },
      pages?.length ? `Read in app · page ${pages.join(', ')}` : 'Read in app'
    );
  }
  (task.resourceLinks || []).forEach((link) => add(link));
  // Start downloading in-app PDFs now, so they open at once when she taps them.
  const inAppKey = items
    .filter((it) => isInAppDocument(it.url, { cmsType: it.cmsType }))
    .map((it) => it.url)
    .join('|');
  useEffect(() => {
    if (Platform.OS === 'web' || !inAppKey) return;
    inAppKey.split('|').forEach((u) => prefetchTaskPdf(u));
  }, [inAppKey]);
  if (!items.length) return null;

  const ack =
    ackProgramId && ackTaskId ? { ackProgramId, ackTaskId } : {};

  return (
    <View style={{ marginTop: 18 }}>
      <ILText role="label" color={G.ink} style={{ marginBottom: sectionHint ? 2 : 4 }}>
        {sectionTitle || 'Batch materials'}
      </ILText>
      {sectionHint ? (
        <ILText role="bodySm" color={G.meta} style={{ marginBottom: 8, fontSize: 13, lineHeight: 18 }}>
          {sectionHint}
        </ILText>
      ) : null}
      {items.map((item, index) => (
        <PickCard
          key={`${documentPathKey(item.url)}-${index}`}
          icon={item.icon}
          title={item.title}
          sub={item.sub}
          onPress={() => {
            if (isInAppDocument(item.url, { cmsType: item.cmsType, mimeType: item.mimeType })) {
              openTaskDocument(navigation, item, ack);
              return;
            }
            if (taskId === 'lep-orientation-schedule') {
              nav.goSchedule?.();
              return;
            }
            openTaskFile(item.url, navigation, item.title, {
              cmsType: item.cmsType,
              mimeType: item.mimeType,
            });
          }}
        />
      ))}
    </View>
  );
}

function ChosenChip({ label, picked, onRemove, disabled, status, progress = null }) {
  const image = picked?.uri && String(picked?.mimeType || '').startsWith('image/');
  // The row itself fills as the bytes go up (UI thread), so she sees each file travelling.
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(progress ?? 0, { duration: progress === 100 ? 220 : 300 });
  }, [progress, fill]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value}%`, opacity: fill.value >= 100 ? 0.55 : 1 }));
  // A video she just recorded or picked: she can watch it here before she submits.
  const video = picked?.uri && String(picked?.mimeType || '').startsWith('video/');
  const [previewing, setPreviewing] = useState(false);
  return (
    <View>
    <View
      style={{
        marginTop: 12,
        borderRadius: 14,
        padding: image ? 10 : 12,
        backgroundColor: G.pink,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {progress !== null ? (
        <Reanimated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(237,29,36,0.16)' }, fillStyle]}
        />
      ) : null}
      {image ? (
        <Image
          source={{ uri: picked.uri }}
          style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: G.line }}
          resizeMode="cover"
        />
      ) : (
        <MaterialIcons name="check-circle" size={18} color={G.cta} />
      )}
      <View style={{ marginLeft: image ? 12 : 8, flex: 1 }}>
        <ILText role="label" color={G.ink} style={{ fontSize: 13 }}>
          {label}
        </ILText>
        {status ? (
          <ILText role="bodySm" color={status.error ? G.cta : G.meta} style={{ marginTop: 2, fontSize: 12 }}>
            {status.text}
          </ILText>
        ) : null}
      </View>
      {onRemove ? <RemoveButton label={`Remove ${label}`} onPress={onRemove} disabled={disabled} /> : null}
    </View>
    {video ? (
      <Pressable
        onPress={() => setPreviewing((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: previewing }}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}
      >
        <MaterialIcons name={previewing ? 'expand-less' : 'play-circle-outline'} size={20} color={G.cta} />
        <ILText role="label" color={G.cta} style={{ marginLeft: 6, fontSize: 13 }}>
          {previewing ? 'Hide preview' : 'Watch before you submit'}
        </ILText>
      </Pressable>
    ) : null}
    {video && previewing ? (
      <View style={{ borderRadius: 14, overflow: 'hidden' }}>
        {/* trackKey null: her own preview is not counted as watching a session. */}
        <PracticeVideo uri={picked.uri} trackKey={null} autoPlay />
      </View>
    ) : null}
    </View>
  );
}

function RemoveButton({ label, onPress, disabled }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        marginLeft: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.7)',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <MaterialIcons name="close" size={18} color={G.ink} />
    </Pressable>
  );
}

/** Native Alert with buttons; web has no Alert, so window.confirm. */
function confirmRemove(name, onYes) {
  const title = 'Remove this file?';
  const body = `${name} will be taken off this task.`;
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (window.confirm(`${title}

${body}`)) onYes();
    return;
  }
  Alert.alert(title, body, [
    { text: 'Keep', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: onYes },
  ]);
}

function chosenLabel(picked) {
  const size = picked?.size ? ` · ${(picked.size / (1024 * 1024)).toFixed(1)} MB` : '';
  return `${picked?.name || 'Chosen file'}${size}`;
}

function hasSubmissionContent(sub) {
  if (!sub) return false;
  if (normalizeSubmissionFiles(sub).length > 0) return true;
  if (String(sub.textValue || '').trim()) return true;
  if (String(sub.linkValue || '').trim()) return true;
  if (sub.form && typeof sub.form === 'object' && Object.keys(sub.form).length > 0) return true;
  if (Array.isArray(sub.checkedItems) && sub.checkedItems.length > 0) return true;
  if (sub.watchCompleted) return true;
  return false;
}

/** What she already handed in — each file on its own row; photos show a thumbnail. */
function SubmittedFilesList({ submission, navigation, title, onRemove, removing }) {
  const files = normalizeSubmissionFiles(submission);
  if (!files.length) return null;
  return (
    <View style={{ marginTop: 10, gap: 8 }}>
      {files.map((file) => {
        const label = submissionFileLabel(file);
        const image = isImageSubmissionFile(file);
        return (
          <Pressable
            key={file.url}
            onPress={() =>
              openSubmittedFile(file.url, navigation, title || label, { mimeType: file.type })
            }
            accessibilityRole="button"
            accessibilityLabel={`Open ${label}`}
            style={{
              borderRadius: 14,
              padding: image ? 10 : 12,
              backgroundColor: G.pink,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {image ? (
              <Image
                source={{ uri: file.url }}
                style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: G.line }}
                resizeMode="cover"
              />
            ) : (
              <MaterialIcons name="insert-drive-file" size={22} color={G.cta} />
            )}
            <ILText role="label" color={G.ink} style={{ marginLeft: image ? 12 : 8, flex: 1, fontSize: 13 }}>
              {label}
            </ILText>
            {onRemove ? (
              <RemoveButton
                label={`Remove ${label}`}
                disabled={removing === file.url}
                onPress={() => confirmRemove(label, () => onRemove(file))}
              />
            ) : (
              <MaterialIcons name="chevron-right" size={18} color={G.meta} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Where CX's review stands: 'approved' | 'reviewing' | 'sentBack' | 'submitted' | null. */
function reviewStateOf(sub) {
  if (!sub) return null;
  const s = sub?.status;
  if (s === 'completed') return 'approved';
  if (s === 'under_review') return 'reviewing';
  if (isSentBack(s)) return 'sentBack';
  if (s === 'submitted') return 'submitted';
  if (hasSubmissionContent(sub) && sub.submittedAt) return 'submitted';
  return null;
}

function reviewDate(sub) {
  const t = sub?.reviewedAt;
  const ms = t?.toMillis ? t.toMillis() : t?.seconds ? t.seconds * 1000 : Date.parse(t || '');
  return Number.isFinite(ms) ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';
}

/** CX's feedback on her work, in the app — the same words she would read in the LMS. */
function ReviewCard({ state, sub }) {
  const feedback = String(sub?.feedback || '').trim();
  if (state !== 'sentBack' && !(state === 'approved' && feedback)) return null;
  const sentBack = state === 'sentBack';
  const when = reviewDate(sub);
  return (
    <View
      style={{
        borderRadius: 18,
        padding: 16,
        marginBottom: 12,
        backgroundColor: sentBack ? '#FFF4D6' : '#E3F1EA',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <MaterialIcons name={sentBack ? 'rate-review' : 'verified'} size={20} color={sentBack ? '#9A5B00' : '#1F7A4D'} />
        <ILText role="label" color={G.ink} style={{ marginLeft: 8, flex: 1 }}>
          {sentBack ? 'Your CX asked for a few changes' : 'Feedback from your CX'}
          {when ? ` · ${when}` : ''}
        </ILText>
      </View>
      {feedback ? (
        <ILText role="body" color={G.ink} style={{ marginTop: 8, fontSize: 14, lineHeight: 21 }}>
          “{feedback}”
        </ILText>
      ) : null}
      {sentBack ? (
        <ILText role="bodySm" color={G.meta} style={{ marginTop: 8, fontSize: 12 }}>
          Your last answer is below — change what is needed and resubmit.
        </ILText>
      ) : null}
    </View>
  );
}

function reviewHeadline(review) {
  // CX does not review every task yet: speak about CX only once they have acted.
  if (review === 'approved') return 'Approved by your CX';
  if (review === 'sentBack') return 'Your CX asked for changes — resubmit when ready';
  return 'Submitted';
}

/** Pink status row after submit — same on every task type. */
function TaskReviewStatusBanner({ review, programId, taskId }) {
  const headline = reviewHeadline(review);
  return (
    <View
      style={{
        borderRadius: 18,
        padding: 16,
        backgroundColor: G.pink,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
      }}
    >
      <MaterialIcons name="check-circle" size={20} color={G.cta} />
      <View style={{ marginLeft: 8, flex: 1 }}>
        <ILText role="label" color={G.ink}>
          {headline}
        </ILText>
        {programId === PROGRAMS.LEP && LEP_AFTER_COPY[taskId] ? (
          <ILText role="bodySm" color={G.ink} style={{ marginTop: 2, fontSize: 13, lineHeight: 18 }}>
            {LEP_AFTER_COPY[taskId]}
          </ILText>
        ) : null}
      </View>
    </View>
  );
}

export default function CourseTaskScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const nav = useLepNav();
  const demo = useCourseDemo();
  const { profile, user, patchProfile } = useAuth();
  const { getTaskSubmission, submitTask } = usePrograms();
  const programId = route.params?.programId || PROGRAMS.LEP;
  const taskId = route.params?.taskId;
  const { batch: cmsBatch } = useLearnerCmsBatch(programId === PROGRAMS.LEP ? 'lep' : 'lep');
  const cmsBatchId = cmsBatch?.id || null;
  const day1Iso = resolveLepDay1Iso(profile, cmsBatch);
  const cohortAlumni =
    programId === PROGRAMS.LEP && resolveLepEnrolledCohortPhase(profile, day1Iso) === 'alumni';
  const alumniPractice = route.params?.alumniPractice === true || cohortAlumni;
  const { unlocked: ritualsUnlocked } = useLepRitualsUnlocked({ cmsBatch });
  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const topInsetRef = useRef(0);
  const [keyboardPad, setKeyboardPad] = useState(0);
  const catalogTask = courseTask(programId, taskId);
  // 100BM's ERRC table is the web LMS grid, not LEP's Week 1 handbook. A handbook she already
  // sent from an older version of the app keeps that form, so her answers stay visible.
  const sentHandbook = (getTaskSubmission(programId, taskId)?.form?.rows || []).some((r) => r?.task);
  const task = useMemo(
    () =>
      programId === PROGRAMS.BM100 && catalogTask?.templateId === TEMPLATE_IDS.ERRC && !sentHandbook
        ? { ...catalogTask, templateId: TEMPLATE_IDS.ERRC_GRID }
        : catalogTask,
    [programId, catalogTask, sentHandbook]
  );
  const ritualsTaskLocked =
    programId === PROGRAMS.LEP &&
    taskId &&
    isLepRitualsCourseTask(taskId) &&
    !ritualsUnlocked &&
    !alumniPractice;
  // Same rule as My Program's phase list: a task in a phase that has not opened yet stays
  // closed wherever it is opened from (calendar, Home, guide). Work she already sent stays
  // viewable; alumni practice is never date-gated.
  const enrolled = isLepEnrolled(profile);
  const phaseLock = useMemo(() => {
    if (programId !== PROGRAMS.LEP || !task?.phase || alumniPractice) return null;
    const flow = { ...lepFlowContextFromBatch({ cmsBatch, day1Iso }), todayIso: todayIsoIST() };
    return phaseLockLabel(coursePhase(programId, task.phase), { enrolled, flow });
  }, [programId, task?.phase, alumniPractice, cmsBatch, day1Iso, enrolled]);
  const next = nextCourseTask(programId, taskId);
  const prev = prevCourseTask(programId, taskId);

  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  // Feedback form inside the task: once it reports "submitted", the task is sent by itself.
  const [formSent, setFormSent] = useState(false);
  const submitRef = useRef(null);
  useEffect(() => {
    if (formSent && link) submitRef.current?.();
  }, [formSent, link]);
  const [form, setForm] = useState({});
  const [checked, setChecked] = useState([]);
  /** { uri, name, mimeType, size } chosen for a file / video task — uploaded on Submit. */
  // Files picked and not yet submitted — each uploading on its own, in pick order.
  const [pending, setPending] = useState([]);
  const picked = pending[0]?.picked || null;
  // Furthest point watched (0–1), and whether playback started — "Mark watched" waits for 90%.
  const [watchMax, setWatchMax] = useState(null);
  const [watchStarted, setWatchStarted] = useState(false);
  const [watchUntracked, setWatchUntracked] = useState(false);
  const [videoUri, setVideoUri] = useState(null);
  const [done, setDone] = useState(false);
  // "Edit and resubmit" on work not yet reviewed reopens the form.
  const [editing, setEditing] = useState(false);
  const submission = getTaskSubmission(programId, taskId);
  const review = reviewStateOf(submission);
  const displayReview =
    review ||
    (hasSubmissionContent(submission) && (submission?.submittedAt || done) ? 'submitted' : null);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [cmsLinks, setCmsLinks] = useState([]);
  const [cmsHint, setCmsHint] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!taskId) return undefined;
    let cancelled = false;
    setCmsHint(null);
    fetchPublishedCmsForTask(programId, taskId, cmsBatchId)
      .then((rows) => {
        if (cancelled) return;
        const links = rows
          .filter((r) => r.url)
          .map((r) => ({
            label: r.title || 'Open file',
            url: r.url,
            cmsType: r.type,
            mimeType: r.mimeType,
          }));
        setCmsLinks(links);
      })
      .catch((e) => {
        if (!cancelled) {
          setCmsLinks([]);
          const code = e?.code || '';
          if (code === 'permission-denied') {
            setCmsHint(TASK_MATERIALS_LOAD_FAILED);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [programId, taskId, cmsBatchId]);

  const taskForFiles = useMemo(
    () => mergeCmsIntoTask(task, cmsLinks, taskId),
    [task, cmsLinks, taskId]
  );

  // Wk3 works from the same resume sample as Resume Preparation.
  const bmFilesTask = useMemo(() => {
    if (programId !== PROGRAMS.BM100 || taskId !== 'bm100-wk3' || taskForFiles?.readingDocument) return taskForFiles;
    const sample = courseTask(programId, BM_RESUME_SAMPLE_TASK_ID)?.readingDocument;
    return sample && taskForFiles ? { ...taskForFiles, readingDocument: sample } : taskForFiles;
  }, [programId, taskId, taskForFiles]);

  useEffect(() => {
    const doc = taskForFiles?.readingDocument?.url;
    if (doc && isInAppDocument(doc)) warmPdfUrl(doc);
    (taskForFiles?.resourceLinks || []).forEach((link) => {
      if (
        link?.url &&
        isInAppDocument(link.url, {
          cmsType: link.cmsType || link.type,
          mimeType: link.mimeType,
        })
      ) {
        warmPdfUrl(link.url);
      }
    });
  }, [taskForFiles]);

  const isPromisesTask = task?.templateId === TEMPLATE_IDS.PROMISES_AGREEMENT;
  const [promisesPdfRead, setPromisesPdfRead] = useState(false);
  const [promisesPdfAvailable, setPromisesPdfAvailable] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!isPromisesTask || !user?.uid || !taskId) return undefined;
      let active = true;
      getTaskReadingAck(user.uid, programId, taskId).then((ok) => {
        if (active) setPromisesPdfRead(ok);
      });
      return () => {
        active = false;
      };
    }, [isPromisesTask, user?.uid, programId, taskId])
  );

  useEffect(() => {
    const docUrl = taskForFiles?.readingDocument?.url;
    if (!isPromisesTask || !docUrl) {
      setPromisesPdfAvailable(false);
      return undefined;
    }
    let active = true;
    remoteUrlIsPdf(docUrl).then((ok) => {
      if (active) setPromisesPdfAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, [isPromisesTask, taskForFiles?.readingDocument?.url]);

  const markPromisesRead = useCallback(() => {
    if (user?.uid && user.uid !== 'preview') {
      setTaskReadingAck(user.uid, programId, taskId).catch(() => {});
    }
    setPromisesPdfRead(true);
  }, [user?.uid, programId, taskId]);

  const openPromisesPdf = useCallback(() => {
    const doc = taskForFiles?.readingDocument;
    if (!doc?.url || !promisesPdfAvailable) return;
    openTaskDocument(
      navigation,
      { url: doc.url, title: doc.label || 'Promises and Agreements', pages: doc.pages },
      { ackProgramId: programId, ackTaskId: taskId }
    );
  }, [navigation, taskForFiles, programId, taskId, promisesPdfAvailable]);

  const isErrcTask = task?.templateId === TEMPLATE_IDS.ERRC;
  const isCoreStoryTask = task?.templateId === 'core-brand-story';
  const isMilestoneTableTask = task?.templateId === 'delta';
  const isBrandVideoScriptTask = task?.templateId === 'brand-video-script';
  const isErrcGridTask = task?.templateId === TEMPLATE_IDS.ERRC_GRID;
  const isBmStitchPracticeTask =
    isCoreStoryTask || isMilestoneTableTask || isBrandVideoScriptTask || isErrcGridTask;
  // Bottom of the back bar: a field scrolled above this is hidden behind it.
  topInsetRef.current = isBmStitchPracticeTask ? insets.top : Math.max(insets.top, 8) + 56;
  /** Brand Creation Video: the Stitch record screen (title sits in the dark recording card). */
  const isBrandVideoRecordTask = TELEPROMPTER_TASK_IDS.has(taskId) && task?.type === TASK_TYPES.VIDEO_RECORD;
  /** 100BM Resume Preparation: session box, steps, the template to look at, then her upload. */
  const isBmResumeTask = taskId === BM_RESUME_TASK_ID && task?.type === TASK_TYPES.FILE_UPLOAD;
  /** 100BM, Wk2 to Graduation: session box, "About this task", her earlier work, then the task. */
  const bmGuide =
    programId === PROGRAMS.BM100 && !isBmStitchPracticeTask && !isBmResumeTask ? bmTaskGuide(taskId) : null;
  const bmBoxed = Boolean(bmGuide) && !isBrandVideoRecordTask;
  const bmCopy = useMemo(() => (bmGuide && task ? bmSessionCopy(task, bmGuide) : null), [bmGuide, task]);
  const allBmSteps = useMemo(() => (programId === PROGRAMS.BM100 ? bmFormSteps(task) : null), [programId, task]);
  // A "Write" answer sent from an older app or the web LMS is free text: it keeps the plain box.
  const bmFreeText =
    task?.type === TASK_TYPES.TEXT &&
    Boolean(allBmSteps && submission?.textValue && !parseBmText(allBmSteps, submission.textValue));
  const bmSteps = bmFreeText ? null : allBmSteps;
  const bmFrom = (id) => (id ? getTaskSubmission(programId, id) : null);
  const bmEarlier = bmGuide?.earlier
    ? earlierBmWork(courseTask(programId, bmGuide.earlier.taskId), bmFrom(bmGuide.earlier.taskId))
    : [];
  const bmPrefill =
    bmSteps && bmGuide?.prefill && !submission ? bmAnswers(bmSteps, savedBmForm(bmFrom(bmGuide.prefill))) : null;
  const bmNotesSeed = bmGuide?.notesFrom ? savedBmForm(bmFrom(bmGuide.notesFrom)) : null;
  const bmDraftId = `bm:${taskId}:${user?.uid || 'guest'}`;
  const videoPoster = getVideoPoster({ taskId, uri: videoUri });
  // Promises and Agreements: no "What you'll have / How to complete" card — the form's own steps say it.
  const lepInside =
    programId === PROGRAMS.LEP && task && !isPromisesTask
      ? {
          category: lepTaskCategoryLabel(task),
          steps: lepTaskInsideSteps(task),
          purpose: lepTaskPurpose(taskId),
        }
      : null;
  const lepAssignment = programId === PROGRAMS.LEP ? lepAssignmentBrief(taskId) : null;
  // Weekly challenge: always the end-of-week summary form (taps + one line). An older free-text
  // answer shows above it; a sent summary shows as text. No batch dates → the form is open.
  const { log: challengeLog } = useLepChallengeLog();
  const challengeDef = programId === PROGRAMS.LEP ? lepChallengeByTaskId(taskId) : null;
  const challengeState = challengeDef
    ? (day1Iso && lepChallengeState(challengeDef, day1Iso)) || lepChallengeOpenState(challengeDef)
    : null;
  const priorText = String(submission?.textValue || '').trim();
  const showChallengeForm = Boolean(challengeState && !isLepChallengeSummaryText(challengeDef, priorText));
  // Quiz tasks: the quiz replaces the text box; passing saves her score as the answer.
  const quizId = programId === PROGRAMS.LEP ? QUIZ_FOR_TASK[taskId] || null : null;
  const [quizPassed, setQuizPassed] = useState(false);
  useEffect(() => {
    if (quizPassed && text) {
      setQuizPassed(false);
      submitRef.current?.();
    }
  }, [quizPassed, text]);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e) => {
      const h = e?.endCoordinates?.height || 0;
      if (Platform.OS === 'ios') {
        setKeyboardPad(Math.max(0, h - Math.max(insets.bottom, 0)));
      }
    };
    const onHide = () => setKeyboardPad(0);
    // Once the keyboard is fully up (and the screen has made room for it), bring the field she
    // tapped into view above it.
    const onShown = () => setTimeout(() => revealFocusedInput(scrollRef, scrollY, { topInset: topInsetRef.current }), 30);
    const show = Keyboard.addListener(showEvt, onShow);
    const hide = Keyboard.addListener(hideEvt, onHide);
    const shown = Keyboard.addListener('keyboardDidShow', onShown);
    return () => {
      show.remove();
      hide.remove();
      shown.remove();
    };
  }, [insets.bottom]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!task) return;
      const uri = await resolveTaskVideoUrl(task);
      if (mounted) setVideoUri(uri);
      // Core Story, Milestone, Script and ERRC show this one: her batch's own recording comes first.
      const own = await batchRecordingUrl(task);
      if (mounted && own && own !== uri) setVideoUri(own);
    })();
    return () => {
      mounted = false;
    };
  }, [task]);

  // A different task: start from a clean form. Only the task's identity resets this —
  // listing the progress data here wiped a picked file whenever any listener fired
  // (returning from the file picker, mid-upload), so the file "disappeared".
  useEffect(() => {
    setText('');
    setLink('');
    setChecked([]);
    setPending([]);
    setWatchMax(null);
    setWatchStarted(false);
    setWatchUntracked(false);

    const saved = isErrcTask ? demo.getSubmission(programId, taskId) : null;
    const savedErrcOk =
      saved?.data?.rows?.length &&
      saved.data.rows[0]?.task !== undefined &&
      Array.isArray(saved.data.activities);
    if (saved?.data && (!isErrcTask || savedErrcOk)) {
      setForm(saved.data);
      setSubmittedAt(saved.submittedAt || null);
    } else if (saved?.data && isErrcTask && saved.data.rows?.[0]?.task !== undefined) {
      setForm({
        ...saved.data,
        activities: initialFormForTemplate(TEMPLATE_IDS.ERRC).activities,
      });
      setSubmittedAt(saved.submittedAt || null);
    } else {
      const blank = initialFormForTemplate(task?.templateId) || {};
      // Day 2 CoDeSeF: "My Goal" is her B-HAG — start it from the B-HAG she already wrote.
      if (task?.templateId === TEMPLATE_IDS.CODESEF) {
        const bhag = String(
          learnerBhagText(profile) || demo.getSubmission('lep', practiceKey('lep-bhag'))?.data?.note || ''
        ).trim();
        if (bhag && !blank.goal) blank.goal = bhag;
      }
      if (task?.templateId === TEMPLATE_IDS.PROMISES_AGREEMENT) {
        const name = String(profile?.displayName || profile?.name || '').trim();
        const phone = String(profile?.phoneNumber || profile?.phone || '').trim();
        const email = String(profile?.email || user?.email || '').trim();
        if (name && !blank.fullName) blank.fullName = name;
        if (phone && !blank.contactNo) blank.contactNo = phone;
        if (email && !blank.email) blank.email = email;
        const linkedin = String(
          profile?.linkedinUrl || profile?.linkedin || profile?.zohoLead?.LinkedIn || ''
        ).trim();
        const salary = String(profile?.salaryRange || profile?.zohoLead?.Annual_Income || '').trim();
        if (linkedin && !blank.linkedinUrl) blank.linkedinUrl = linkedin;
        if (salary && !blank.salaryRange) blank.salaryRange = salary;
        if (!blank.agreementDate) {
          blank.agreementDate = new Date().toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          });
        }
      }
      setForm(blank);
      setSubmittedAt(null);
    }
    setEditing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId, taskId, task?.templateId]);

  // Done state follows the data (her submission arriving, CX review) without touching the form.
  useEffect(() => {
    setDone(
      isProgramTaskDone(programId, taskId, {
        isDone: demo.isDone,
        getTaskSubmission,
      })
    );
  }, [programId, taskId, demo.isDone, demo.done, getTaskSubmission]);

  // Whenever she has handed it in, the screen shows what she sent: after submitting, when she
  // opens it again, when it is sent back, and when she edits it. (It loaded only when sent back
  // or editing, so a submitted form opened blank — "I Respond: 0 · I React: 0".)
  // Her submission can arrive after the screen opens, so its arrival reloads it once.
  const hasSubmission = Boolean(submission && (hasSubmissionContent(submission) || submission.form || submission.templateData));
  const prefillKey = `${taskId}|${review}|${editing}|${hasSubmission}`;
  useEffect(() => {
    if (!submission || !hasSubmission) return;
    if (submission.textValue) setText(submission.textValue);
    if (bmSteps && task?.type === TASK_TYPES.TEXT && submission.textValue) {
      setForm(parseBmText(bmSteps, submission.textValue) || {});
      return;
    }
    if (submission.linkValue) setLink(submission.linkValue);
    if (Array.isArray(submission.checkedItems)) setChecked(submission.checkedItems);
    // The app saves `form`; the web LMS saves `templateData.fields`. Laid over the blank form,
    // so a field an older submission lacks still shows (a bare web copy drew no rows at all).
    const td = submission.templateData;
    const savedForm =
      // Written by both the app and the web LMS, so it is always the latest.
      (programId === PROGRAMS.BM100 && !isErrcTask && td?.rows?.length ? { rows: td.rows } : null) ||
      (programId === PROGRAMS.BM100 && !isErrcTask && td?.fields && typeof td.fields === 'object' ? td.fields : null) ||
      submission.form ||
      (td && typeof td.fields === 'object' ? td.fields : null) ||
      (td && typeof td === 'object' && !td.fields ? td : null);
    if (savedForm && typeof savedForm === 'object') {
      setForm({ ...(initialFormForTemplate(task?.templateId) || {}), ...savedForm });
    }
  }, [prefillKey]);

  // Some players (an old YouTube embed) report no progress — never leave the learner stuck.
  useEffect(() => {
    if (!watchStarted || watchMax !== null) return undefined;
    const t = setTimeout(() => setWatchUntracked(true), 30000);
    return () => clearTimeout(t);
  }, [watchStarted, watchMax]);

  // Each file starts uploading the moment she picks it, so Submit is only the quick save.
  // pending item: { id, picked, status: 'uploading' | 'ready' | 'error', pct, uploaded }
  const jobs = useRef(new Map());
  const canUpload = !!user?.uid && user.uid !== 'preview';

  const patchPending = (id, patch) =>
    setPending((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  const dropJob = (id) => {
    const job = jobs.current.get(id);
    jobs.current.delete(id);
    if (!job) return;
    try {
      job.task?.cancel();
    } catch {
      /* already finished */
    }
    job.promise?.then(discardUploadedFile).catch(() => {});
  };

  const startUpload = (id, chosen) => {
    if (!canUpload || !task?.id) return null;
    const job = { task: null, promise: null };
    jobs.current.set(id, job);
    patchPending(id, { status: 'uploading', pct: 0, uploaded: null });
    job.promise = uploadTaskSubmission({
      programId,
      userId: user.uid,
      taskId: task.id,
      kind: task.type === TASK_TYPES.VIDEO_RECORD ? 'video' : 'file',
      picked: chosen,
      onTask: (t) => {
        job.task = t;
      },
      onProgress: (pct) => jobs.current.get(id) === job && patchPending(id, { pct }),
    });
    job.promise.then(
      (uploaded) => jobs.current.get(id) === job && patchPending(id, { status: 'ready', pct: 100, uploaded }),
      () => jobs.current.get(id) === job && patchPending(id, { status: 'error', pct: null })
    );
    return job;
  };

  /** `ready`: a clip already recorded in the app (Brand Creation Video), so no picker opens. */
  const pickFile = async (source, ready = null) => {
    try {
      const chosen = ready
        ? [ready]
        : source === 'file'
          ? isMultiFileUploadTask(task)
            ? await pickTaskDocuments(
                task?.id === 'lep-day8-preparation' ? { types: DECK_DOCUMENT_TYPES } : undefined
              )
            : [await pickTaskDocument()].filter(Boolean)
          : source === 'photo-camera' || source === 'photo-library'
            ? [await pickTaskPhoto(source === 'photo-camera' ? 'camera' : 'library')].filter(Boolean)
            : [await pickTaskVideo(source)].filter(Boolean);
      if (!chosen.length) return;
      const items = chosen.map((c, i) => ({
        id: `${Date.now()}-${i}-${c.name}`,
        picked: c,
        status: canUpload ? 'uploading' : 'ready',
        pct: 0,
        uploaded: null,
      }));
      if (isMultiFileUploadTask(task)) {
        // VIA report + photos: every pick is added below the ones already waiting.
        setPending((list) => [...list, ...items]);
      } else {
        // One-file tasks: a new pick replaces the old one.
        pending.forEach((it) => dropJob(it.id));
        setPending(items);
      }
      items.forEach((it) => startUpload(it.id, it.picked));
    } catch (e) {
      showAlert(e?.code === 'permission' ? 'Permission needed' : 'Could not use that file', e?.message || 'Try again.');
    }
  };

  const unpick = (id) => {
    dropJob(id);
    setPending((list) => list.filter((it) => it.id !== id));
  };

  // Leaving the task (or opening another) drops uploads she never submitted.
  useEffect(
    () => () => {
      [...jobs.current.keys()].forEach(dropJob);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [taskId]
  );

  const [removingUrl, setRemovingUrl] = useState(null);
  const removeFile = async (file) => {
    if (!user?.uid || user.uid === 'preview' || removingUrl) return;
    setRemovingUrl(file.url);
    try {
      await removeSubmissionFile({
        programId,
        userId: user.uid,
        taskId,
        submission: getTaskSubmission(programId, taskId),
        url: file.url,
      });
    } catch (e) {
      showAlert('Could not remove that file', e?.message || 'Try again.');
    } finally {
      setRemovingUrl(null);
    }
  };

  const submit = async () => {
    if (syncing || !task?.id) return;
    if (isPromisesTask && !promisesPdfRead) {
      Alert.alert(
        'Read the PDF first',
        'Open Promises and Agreements above, read the full document, then return here to sign and submit.'
      );
      return;
    }
    setSyncing(true);
    try {
      let uploaded = null;
      const isUpload = task.type === TASK_TYPES.FILE_UPLOAD || task.type === TASK_TYPES.VIDEO_RECORD;
      // Preview / demo learners have no Storage folder; real learners always upload.
      if (isUpload && pending.length && canUpload) {
        // Usually already up. Still going: wait for it. Failed: try once more now.
        const list = await Promise.all(
          pending.map((it) => {
            let job = jobs.current.get(it.id);
            if (!job || it.status === 'error') job = startUpload(it.id, it.picked);
            return job.promise;
          })
        );
        jobs.current.clear(); // submitted: keep the files
        uploaded = { ...list[list.length - 1], batch: list };
      }
      let formPayload = form;
      if (
        task?.templateId === TEMPLATE_IDS.PROMISES_AGREEMENT &&
        form?.signatureUri &&
        !form?.signatureUrl &&
        canUpload &&
        user?.uid &&
        user.uid !== 'preview'
      ) {
        const signatureUrl = await uploadFile(
          `lep/${user.uid}/${taskId}/signature.jpg`,
          form.signatureUri,
          'image/jpeg'
        );
        formPayload = { ...form, signatureUrl };
        setForm(formPayload);
      }
      if (task?.templateId === TEMPLATE_IDS.PROMISES_AGREEMENT && formPayload) {
        const profilePatch = {};
        const fullName = String(formPayload.fullName || '').trim();
        if (fullName) {
          profilePatch.displayName = fullName;
          profilePatch.name = fullName;
        }
        const linkedinUrl = String(formPayload.linkedinUrl || '').trim();
        if (linkedinUrl) profilePatch.linkedinUrl = linkedinUrl;
        const salaryRange = String(formPayload.salaryRange || '').trim();
        if (salaryRange) profilePatch.salaryRange = salaryRange;
        if (Object.keys(profilePatch).length) {
          patchProfile(profilePatch);
          if (user?.uid && user.uid !== 'preview') {
            updateUserProfile(user.uid, profilePatch).catch(() => {});
            const zohoFields = {};
            if (fullName) zohoFields.displayName = fullName;
            if (linkedinUrl) zohoFields.linkedinUrl = linkedinUrl;
            if (salaryRange) zohoFields.salaryRange = salaryRange;
            if (Object.keys(zohoFields).length) saveWelcomeProfileFields(zohoFields).catch(() => {});
          }
        }
      }
      const saving = submitTask(
        programId,
        task,
        lmsFieldsForJourneyTask(task, {
          text: bmSteps ? composeBmText(bmSteps, form) : text,
          link,
          form: formPayload,
          checked,
          uploaded,
          programId,
        })
      );
      // Firestore shows the write on this phone at once and keeps it until the server has it:
      // don't hold her on "Saving…" for the server's ack — on weak phones and networks that was
      // seconds per Submit. Only a real failure speaks up.
      saving.catch((e) =>
        showAlert('Not saved yet', `${TASK_SAVE_FAILED}${e?.message ? `\n\n(${e.message})` : ''}`)
      );
      if (isErrcTask) {
        demo.saveSubmission(programId, taskId, form);
        setSubmittedAt(Date.now());
      }
      demo.markDone(programId, taskId);
      if (programId === 'lep') {
        demo.recordLepActiveDay?.(todayIsoIST());
      }
      setDone(true);
      setEditing(false);
      setPending([]);
    } catch (e) {
      showAlert(
        'Not saved yet',
        e?.message && !String(e.message).toLowerCase().includes('zoho')
          ? `${TASK_SAVE_FAILED}\n\n(${e.message})`
          : TASK_SAVE_FAILED
      );
    } finally {
      setSyncing(false);
    }
  };
  submitRef.current = submit;

  const dateLocked = Boolean(phaseLock) && !hasSubmissionContent(submission) && !done;
  if (!task || ritualsTaskLocked || dateLocked) {
    return (
      <Page>
        <StatusBar style="dark" />
        <View style={{ paddingTop: Math.max(insets.top, 8) }}>
          <GuestBackBar
            title="Task"
            sub={ritualsTaskLocked || dateLocked ? 'Locked' : 'Not found'}
            onBack={() => navigation.goBack()}
          />
        </View>
        {ritualsTaskLocked ? (
          <ILText role="body" color={G.meta} align="center" style={{ marginTop: 40, paddingHorizontal: 24 }}>
            The 5 Daily Rituals unlock after your Day 1 and Day 2 sessions (from Monday of Week 1).
          </ILText>
        ) : dateLocked ? (
          <View style={{ marginTop: 40, paddingHorizontal: 24, alignItems: 'center' }}>
            <ILText role="title" color={G.ink} align="center">
              {task.title}
            </ILText>
            <ILText role="body" color={G.meta} align="center" style={{ marginTop: 10 }}>
              {`${phaseLock.text}. You can open it from that day.`}
            </ILText>
            {phaseLock.enroll ? (
              <View style={{ marginTop: 20, alignSelf: 'stretch' }}>
                <RedCta label="Complete enrollment" icon="lock-open" onPress={nav.goEnroll} />
              </View>
            ) : null}
          </View>
        ) : null}
      </Page>
    );
  }

  const type = task.type;
  const multiFileUpload = isMultiFileUploadTask(task);
  const canAddAnotherFile =
    multiFileUpload && done && !editing && displayReview === 'submitted';
  // Her own upload can come off until CX has acted on it (approved, or locked while reviewing).
  const canRemoveFiles = displayReview !== 'approved' && displayReview !== 'reviewing';
  const isUploadTask = type === TASK_TYPES.FILE_UPLOAD || type === TASK_TYPES.VIDEO_RECORD;
  // Each file's row says where its upload is; the button sums them up.
  const uploading = pending.filter((it) => it.status === 'uploading');
  const allUp = pending.length > 0 && pending.every((it) => it.status === 'ready');
  const overallPct = pending.length
    ? Math.round(pending.reduce((sum, it) => sum + (it.status === 'ready' ? 100 : it.pct || 0), 0) / pending.length)
    : 0;
  const showReviewBanner = Boolean(displayReview && hasSubmissionContent(submission));
  const items = task.checklistItems || [];
  // Watched 90%, or the player cannot report progress (never strand her).
  const canMarkWatched = !!videoUri && ((watchMax || 0) >= 0.9 || watchUntracked);
  const ready =
    type === TASK_TYPES.TEXT
      ? bmSteps
        ? bmMissing(bmSteps, form).length === 0
        : !!text.trim()
      : type === TASK_TYPES.LINK || type === TASK_TYPES.RECURRING_POST
        ? task?.formUrl
          ? formSent
          : !!link.trim() && (!bmGuide?.links || bmGuide.links.pattern.test(link))
        : type === TASK_TYPES.CHECKLIST
          ? items.length > 0 && checked.length >= items.length
          : type === TASK_TYPES.WATCH_ONLY
            ? canMarkWatched
            : type === TASK_TYPES.EDITABLE_TEMPLATE
              ? task.templateId
                ? (isPromisesTask ? promisesPdfRead : true) &&
                  (task.templateId
                    ? isTemplateComplete(task.templateId, form)
                    : isGenericTemplateComplete(form))
                : isGenericTemplateComplete(form)
              : !!picked; // file / video: a (re)submission needs a file chosen now

  const baseCta =
    type === TASK_TYPES.WATCH_ONLY
      ? 'Mark watched'
      : type === TASK_TYPES.VIDEO_RECORD
        ? 'Submit video'
        : type === TASK_TYPES.FILE_UPLOAD
          ? 'Submit file'
          : type === TASK_TYPES.EDITABLE_TEMPLATE
            ? isErrcTask && done
              ? 'Resubmit ERRC table'
              : task.templateId
                ? getSubmitLabel(task.templateId)
                : 'Submit form'
            : type === TASK_TYPES.CHECKLIST
              ? 'Submit checklist'
              : type === TASK_TYPES.LINK || type === TASK_TYPES.RECURRING_POST
                ? 'Submit link'
                : 'Submit answer';
  const cta =
    review === 'sentBack' || editing ? 'Resubmit' : alumniPractice ? alumniSubmitCta(baseCta) : baseCta;
  const submitFiles = pending.length > 1 ? `Submit ${pending.length} files` : canAddAnotherFile ? 'Submit this file' : cta;
  const uploadCta = syncing
    ? { label: 'Saving…', progress: null, done: true }
    : uploading.length
      ? {
          label: pending.length > 1 ? `Uploading ${pending.length - uploading.length + 1} of ${pending.length} · ${overallPct}%` : `Uploading ${overallPct}%`,
          progress: overallPct,
          done: false,
        }
      : { label: submitFiles, progress: null, done: allUp };

  const submittedLabel =
    submittedAt
      ? alumniPractice
        ? `Last refresh ${new Date(submittedAt).toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}`
        : `Submitted ${new Date(submittedAt).toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}`
      : alumniPractice
        ? 'Practice saved'
        : 'Submitted';

  const goNext = () => {
    if (next) nav.goCourseTask(programId, next.id);
    else navigation.goBack();
  };

  const goPrev = () => {
    if (prev) nav.goCourseTask(programId, prev.id);
    else navigation.goBack();
  };

  // Keyboard already open (moving to the next field): bring the new field into view now.
  // Otherwise keyboardDidShow does it once the keyboard is up.
  const scrollOnFocus = useCallback(() => {
    if (!Keyboard.isVisible?.()) return;
    setTimeout(() => revealFocusedInput(scrollRef, scrollY, { topInset: topInsetRef.current }), 60);
  }, []);

  const attemptSubmit = () => {
    if (syncing) return;
    if (isPromisesTask && !promisesPdfRead) {
      Alert.alert(
        'Read the agreement first',
        'Scroll through the full Promises and Agreements text on this screen and tap “I have read the full agreement” before you sign.'
      );
      return;
    }
    if (!ready) {
      // Never a silent no-op: say what is still missing.
      if (isPromisesTask) {
        const missing = missingPromisesAgreementFields(form);
        if (missing.length) {
          Alert.alert('Almost done', `Please complete:\n\n• ${missing.join('\n• ')}`);
        }
      } else if (bmSteps) {
        const missing = bmMissing(bmSteps, form);
        const shown = missing.slice(0, 6).map((m) => `• ${m}`);
        if (missing.length > 6) shown.push(`• and ${missing.length - 6} more`);
        showAlert('Almost done', `Still to write:\n\n${shown.join('\n')}`);
      } else if (bmGuide?.links) {
        showAlert('Almost done', 'Paste your LinkedIn link first. It has linkedin.com in it.');
      } else if (bmGuide?.notes) {
        showAlert('Almost done', 'Record your video, or upload one, before you submit.');
      } else if (bmGuide && type === TASK_TYPES.CHECKLIST) {
        showAlert('Almost done', 'Tick the box once you have presented.');
      } else if (bmGuide && type === TASK_TYPES.FILE_UPLOAD) {
        showAlert('Almost done', 'Tap Choose file and pick your resume before you submit.');
      } else if (isErrcGridTask) {
        showAlert('Almost done', 'Type at least one task and fill one of its boxes. Every row you have written in needs its task name.');
      } else if (type === TASK_TYPES.EDITABLE_TEMPLATE) {
        Alert.alert('Almost done', 'Please fill in every required field (marked *) before you submit.');
      }
      return;
    }
    submit();
  };

  if (isBrandVideoScriptTask && type === TASK_TYPES.EDITABLE_TEMPLATE) {
    return (
      <Page>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={{ flex: 1 }} {...taskKeyboardAvoidingProps()} keyboardVerticalOffset={0}>
          <EditableTemplateForm
            templateId={task.templateId}
            form={form}
            setForm={setForm}
            promisesPdfRead={true}
            onInputFocus={scrollOnFocus}
            taskId={taskId}
            syncing={syncing}
            onFormSubmit={attemptSubmit}
            onBack={() => navigation.goBack()}
            footer={<TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} />}
            videoUri={videoUri}
            videoPoster={videoPoster}
            watchMax={watchMax}
            watchUntracked={watchUntracked}
            onWatchStart={() => setWatchStarted(true)}
            onWatchProgress={(f) => setWatchMax((m) => Math.max(m || 0, f))}
            onMarkWatched={() => setWatchMax(1)}
          />
        </KeyboardAvoidingView>
      </Page>
    );
  }

  return (
    <Page>
      <StatusBar style={isBmStitchPracticeTask ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        {...taskKeyboardAvoidingProps()}
        // The view starts at the very top of the screen, so no offset: the old header-height
        // offset (~100 pt) left that much of the form under the iPhone keyboard.
        keyboardVerticalOffset={0}
      >
        {!isBmStitchPracticeTask ? (
          <View style={{ paddingTop: Math.max(insets.top, 8) }}>
            <GuestBackBar
              title={task.title}
              sub={
                alumniPractice
                  ? alumniTaskSubtitle(task)
                  : `${COURSE_LABEL[programId]} · ${task.kind}${task.week ? ` · ${task.week}` : ''}`
              }
              onBack={() => navigation.goBack()}
            />
          </View>
        ) : null}
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          {...taskScrollKeyboardProps()}
          style={isBmStitchPracticeTask ? { flex: 1, backgroundColor: '#FAF9F2' } : { flex: 1 }}
          onScroll={(e) => {
            scrollY.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={32}
          contentContainerStyle={{
            paddingHorizontal: isBmStitchPracticeTask ? 0 : 20,
            paddingBottom: taskScrollBottomPad(insets, keyboardPad, LIQUID_TAB_PAD),
          }}
        >
        {!isBmStitchPracticeTask && !isBrandVideoRecordTask && !isBmResumeTask && !bmBoxed ? (
          <>
            <ILText role="eyebrow" color={G.cta} style={[af, { marginTop: 8, fontSize: 10 }]}>
              {alumniPractice ? 'Alumni monthly practice' : task.kind}
            </ILText>
            <ILText
              role="display"
              color={G.ink}
              style={{ marginTop: 8, fontFamily: IL_FONTS.display, fontSize: 28, lineHeight: 34 }}
            >
              {task.title}
            </ILText>
          </>
        ) : null}
        {alumniPractice ? <AlumniPracticeNote key={task.id} /> : null}

        {(!(lepInside?.steps?.length) || task.formUrl) && task.description && !isBmStitchPracticeTask && !isBrandVideoRecordTask && !isBmResumeTask && !bmBoxed ? (
          <ILText role="body" color={G.body} style={{ marginTop: 10, fontSize: 15, lineHeight: 22 }}>
            {alumniPractice
              ? 'Use the same steps you did in LEP — update your answers for where you are now.'
              : task.description}
          </ILText>
        ) : null}

        {/* Feedback forms explain themselves: no "What you'll have" / "How to complete" card. */}
        {lepInside?.steps?.length && !task.formUrl && taskId === 'lep-prep-nsdc' && !alumniPractice ? (
          <NsdcRegistrationFlipCard
            why={lepInside.purpose?.why}
            gain={lepInside.purpose?.gain}
            steps={lepInside.steps}
          />
        ) : null}
        {lepInside?.steps?.length && !task.formUrl && (taskId !== 'lep-prep-nsdc' || alumniPractice) ? (
          <LepTaskInsightFlipCard
            backgroundColor={G.pink}
            front={{
              eyebrow: alumniPractice
                ? "What you'll gain from this refresh"
                : "What you'll have when you're done",
              content: (
                <>
                  {lepInside.purpose?.why ? (
                    <ILText role="bodySm" color={G.body} style={{ fontSize: 14, lineHeight: 20, marginBottom: 10 }}>
                      {lepInside.purpose.why}
                    </ILText>
                  ) : null}
                  <ILText role="body" color={G.ink} style={{ fontSize: 15, lineHeight: 22 }}>
                    {lepInside.purpose?.gain ||
                      (alumniPractice
                        ? alumniFlipGainFallback()
                        : 'One more step done on your LEP journey.')}
                  </ILText>
                </>
              ),
            }}
            back={{
              eyebrow: alumniPractice
                ? `How to do this refresh · ${lepInside.category}`
                : `How to complete it · ${lepInside.category}`,
              content: (
                <>
                  {lepInside.steps.map((line, idx) => (
                    <ILText
                      key={idx}
                      role="bodySm"
                      color={G.ink}
                      style={{ marginTop: idx === 0 ? 0 : 8, fontSize: 14, lineHeight: 20 }}
                    >
                      {idx + 1}. {line}
                    </ILText>
                  ))}
                </>
              ),
            }}
          />
        ) : null}

        {lepAssignment ? (
          <LepAssignmentBriefCard
            title={lepAssignment.title}
            items={lepAssignment.items}
            intro={lepAssignment.intro}
            note={lepAssignment.note}
          />
        ) : null}
        {taskId === 'lep-community-schedule' && !alumniPractice ? (
          <Pressable
            onPress={() =>
              nav.goTickets?.({ subject: 'Which Thursday community track is for me?', category: 'course' })
            }
            accessibilityRole="button"
            style={{
              marginTop: 12,
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 999,
              borderWidth: 1,
              borderColor: G.dash,
              backgroundColor: G.white,
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}
          >
            <MaterialIcons name="support-agent" size={18} color={G.ink} style={{ marginRight: 8 }} />
            <ILText role="label" color={G.ink} style={{ fontSize: 13 }}>
              Ask my CEM
            </ILText>
          </Pressable>
        ) : null}

        {videoUri &&
        type !== TASK_TYPES.WATCH_ONLY &&
        (taskId === 'lep-resume-linkedin' || taskId === 'lep-resume-template-study') ? (
          <View style={{ marginTop: 18 }}>
            <ILText role="label" color={G.ink} style={{ marginBottom: 8 }}>
              {lepTaskWatchLabel(taskId)}
            </ILText>
            <PracticeVideo uri={videoUri} poster={videoPoster} height={200} trackKey={`${programId}:${taskId}`} />
          </View>
        ) : null}

        {isBmResumeTask ? (
          <View style={{ marginTop: 8 }}>
            <BrandVideoSessionBox
              task={task}
              copy={RESUME_BRIDGE_COPY}
              hint={RESUME_BRIDGE_COPY.sessionHint}
              trackKeyPrefix="resume-bridge"
            />
            <BrandVideoAboutBox
              kicker="About this task · Resume"
              title="Draft your resume"
              description={RESUME_BRIDGE_COPY.about}
              steps={BM_RESUME_STEPS}
            />
          </View>
        ) : null}

        {bmBoxed ? (
          <View style={{ marginTop: 8 }}>
            <BrandVideoSessionBox
              key={taskId}
              task={task}
              copy={bmCopy}
              hint="Watch it first, or skip it and start the task."
              trackKeyPrefix="bm-session"
              placeholder
            />
            <BrandVideoAboutBox
              kicker={`About this task · ${bmGuide.meta}`}
              title={bmGuide.title}
              description={task.description}
              steps={bmGuide.steps}
            />
            {bmGuide.earlier ? <BmEarlierWork key={`earlier-${taskId}`} title={bmGuide.earlier.title} groups={bmEarlier} /> : null}
          </View>
        ) : null}

        <TaskFiles
          task={bmFilesTask}
          taskId={taskId}
          skipReadingDocument={isPromisesTask}
          sectionTitle={
            taskId === 'lep-prep-nsdc' ? 'NSDC registration portal' : isBmResumeTask || bmBoxed ? 'For your reference' : undefined
          }
          sectionHint={
            taskId === 'lep-prep-nsdc'
              ? 'One-time learner registration on the government Skill India Digital hub.'
              : undefined
          }
        />
        {cmsHint && !cmsLinks.length ? (
          <ILText role="bodySm" color={G.meta} style={{ marginTop: 14, fontSize: 13, lineHeight: 18 }}>
            {cmsHint}
          </ILText>
        ) : null}

        {/* Brand Creation / Imperfect Brand Video: the session box below already holds this video. */}
        {videoUri &&
        type !== TASK_TYPES.WATCH_ONLY &&
        !isBmStitchPracticeTask &&
        !isBrandVideoRecordTask &&
        !isBmResumeTask &&
        !bmBoxed &&
        taskId !== 'lep-resume-linkedin' &&
        taskId !== 'lep-resume-template-study' ? (
          <View style={{ marginTop: 18 }}>
            <ILText role="label" color={G.ink} style={{ marginBottom: 8 }}>
              {lepTaskWatchLabel(taskId)}
            </ILText>
            <PracticeVideo uri={videoUri} poster={videoPoster} height={200} trackKey={`${programId}:${taskId}`} />
          </View>
        ) : null}

        {quizId ? (
          <QuizView
            quizId={quizId}
            doneText={done && !editing ? priorText || text : ''}
            onPass={(summary) => {
              setText(summary);
              setQuizPassed(true);
            }}
          />
        ) : null}

        {taskId === 'lep-challenge-4' ? (
          <LepGraduationStoryForm initialText={priorText} onChangeText={setText} />
        ) : null}

        {type === TASK_TYPES.TEXT && showChallengeForm && !quizId ? (
          <LepChallengeSummaryForm
            state={challengeState}
            log={challengeLog}
            onChangeText={setText}
            earlierText={priorText}
          />
        ) : null}

        {bmSteps ? (
          <BmStepForm
            key={taskId}
            draftId={bmDraftId}
            steps={bmSteps}
            form={form}
            setForm={setForm}
            seed={bmPrefill}
            seedNote="We brought in what you wrote in your earlier strategy task. Change anything you like."
            onInputFocus={scrollOnFocus}
          />
        ) : null}

        {type === TASK_TYPES.TEXT && !bmSteps && !showChallengeForm && !quizId && taskId !== 'lep-challenge-4' ? (
          <WhiteCard style={{ marginTop: 18, borderRadius: 18, padding: 14 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              onFocus={scrollOnFocus}
              placeholder={task.placeholder || 'Type your answer'}
              placeholderTextColor="#B8B4A8"
              multiline
              style={{
                minHeight: 140,
                fontFamily: IL_FONTS.regular,
                fontSize: 15,
                color: G.ink,
              }}
            />
          </WhiteCard>
        ) : null}

        {task?.formUrl ? (
          <FeedbackFormView
            url={task.formUrl}
            profile={profile}
            done={(done || formSent) && !editing}
            onDone={() => {
              setLink(task.formUrl);
              setFormSent(true);
            }}
          />
        ) : bmGuide?.links && type === TASK_TYPES.LINK ? (
          <BmLinkField
            label={task.linkLabel}
            value={link}
            onChangeText={setLink}
            links={bmGuide.links}
            onFocus={scrollOnFocus}
          />
        ) : type === TASK_TYPES.LINK || type === TASK_TYPES.RECURRING_POST ? (
          <WhiteCard style={{ marginTop: 18, borderRadius: 18, padding: 14 }}>
            <TextInput
              value={link}
              onChangeText={setLink}
              onFocus={scrollOnFocus}
              autoCapitalize="none"
              placeholder={task.linkLabel || 'https://'}
              placeholderTextColor="#B8B4A8"
              style={{ fontFamily: IL_FONTS.regular, fontSize: 15, color: G.ink }}
            />
          </WhiteCard>
        ) : null}

        {type === TASK_TYPES.WATCH_ONLY ? (
          <View style={{ marginTop: 18 }}>
            {videoUri ? (
              <PracticeVideo
                uri={videoUri}
                poster={videoPoster}
                height={210}
                trackKey={`${programId}:${taskId}`}
                onStart={() => setWatchStarted(true)}
                onProgress={(f) => setWatchMax((m) => Math.max(m || 0, f))}
              />
            ) : (
              <ILText role="bodySm" color={G.meta} style={{ fontSize: 13 }}>
                Loading session recording…
              </ILText>
            )}
            {!canMarkWatched && videoUri && !done ? (
              <ILText role="bodySm" color={G.meta} align="center" style={{ marginTop: 10, fontSize: 12 }}>
                {watchMax
                  ? `Watched ${Math.round(watchMax * 100)}% — keep going to mark it watched.`
                  : 'Watch the video to mark it watched.'}
              </ILText>
            ) : null}
          </View>
        ) : null}

        {type === TASK_TYPES.CHECKLIST ? (
          <WhiteCard style={{ marginTop: 18, borderRadius: 18, paddingHorizontal: 14 }}>
            {items.map((item, i) => {
              const on = checked.includes(item);
              return (
                <Pressable
                  key={item}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={item}
                  onPress={() =>
                    setChecked((prev) =>
                      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                    )
                  }
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    minHeight: 44,
                    borderBottomWidth: i === items.length - 1 ? 0 : 1,
                    borderBottomColor: G.line,
                  }}
                >
                  <MaterialIcons
                    name={on ? 'check-circle' : 'radio-button-unchecked'}
                    size={22}
                    color={on ? G.ink : '#C8C4B6'}
                  />
                  <ILText role="label" color={G.ink} style={{ flex: 1, marginLeft: 12, fontSize: 14 }}>
                    {item}
                  </ILText>
                </Pressable>
              );
            })}
          </WhiteCard>
        ) : null}

        {type === TASK_TYPES.VIDEO_RECORD ? (
          <View style={{ marginTop: 8 }}>
            {isBrandVideoRecordTask ? (
              <>
                <BrandVideoSessionBox
                  task={task}
                  fallbackTask={courseTask(programId, BRAND_SCRIPT_TASK_ID)}
                  {...(bmCopy ? { copy: bmCopy } : null)}
                />
                <BrandVideoAboutBox description={task.description} />
                <BrandVideoRecordPanel
                  kicker={[task.kind, task.week].filter(Boolean).join(' · ')}
                  title={task.title}
                  hint="Your phone's camera opens. Imperfect is fine."
                  onRecord={Platform.OS !== 'web' ? () => pickFile('camera') : null}
                  onUpload={() => pickFile('library')}
                  programId={programId}
                  getTaskSubmission={getTaskSubmission}
                  onRecorded={Platform.OS !== 'web' ? (picked) => pickFile('camera', picked) : null}
                />
                <BrandVideoTeleprompter
                  programId={programId}
                  getTaskSubmission={getTaskSubmission}
                  onOpenScriptTask={() => nav.goCourseTask(programId, BRAND_SCRIPT_TASK_ID)}
                />
              </>
            ) : null}
            {bmBoxed ? (
              <BmVideoTask
                key={taskId}
                draftId={bmDraftId}
                task={task}
                guide={bmGuide}
                seed={bmNotesSeed}
                onInputFocus={scrollOnFocus}
                onRecord={Platform.OS !== 'web' ? () => pickFile('camera') : null}
                onUpload={() => pickFile('library')}
                onRecorded={Platform.OS !== 'web' ? (clip) => pickFile('camera', clip) : null}
              />
            ) : null}
            {Platform.OS !== 'web' && !isBrandVideoRecordTask && !bmBoxed ? (
              <PickCard
                icon="videocam"
                title="Record video"
                sub="Use the camera on this phone · up to 5 min"
                onPress={() => pickFile('camera')}
              />
            ) : null}
            {!isBrandVideoRecordTask && !bmBoxed ? (
              <PickCard
                icon="video-library"
                title="Choose from library"
                sub="Pick a video already on this phone · up to 200 MB"
                onPress={() => pickFile('library')}
              />
            ) : null}
                        <SubmittedFilesList
              submission={getTaskSubmission(programId, taskId)}
              navigation={navigation}
              title={task.title}
              onRemove={canRemoveFiles ? removeFile : null}
              removing={removingUrl}
            />
            {pending.map((it) => (
              <ChosenChip
                key={it.id}
                label={chosenLabel(it.picked)}
                picked={it.picked}
                disabled={syncing}
                onRemove={() => unpick(it.id)}
                progress={it.status === 'uploading' ? it.pct || 0 : it.status === 'ready' ? 100 : null}
                status={
                  it.status === 'uploading'
                    ? { text: `Uploading ${it.pct || 0}%` }
                    : it.status === 'ready'
                      ? { text: 'Uploaded ✓ — tap Submit to add it' }
                      : { text: 'Upload stopped — Submit will try again', error: true }
                }
              />
            ))}
          </View>
        ) : null}

        {type === TASK_TYPES.FILE_UPLOAD ? (
          <View style={{ marginTop: 8 }}>
            {isPhotoUploadTask(task) ? (
              <>
                {Platform.OS !== 'web' ? (
                  <PickCard
                    icon="photo-camera"
                    title="Take photo"
                    sub="Use the camera · face visible, plain background · up to 15 MB"
                    onPress={() => pickFile('photo-camera')}
                  />
                ) : null}
                <PickCard
                  icon="collections"
                  title="Choose from gallery"
                  sub="Pick a photo on this phone · up to 15 MB"
                  onPress={() => pickFile('photo-library')}
                />
              </>
            ) : (
              <PickCard
                icon="attach-file"
                title="Choose file"
                sub={
                  taskId === 'lep-via-survey'
                    ? 'Add your VIA report · PDF or photo · up to 15 MB'
                    : taskId === 'lep-day8-preparation'
                      ? 'Your deck and Graduation Report · PDF, PowerPoint or Word · up to 15 MB each'
                      : 'PDF, Word or photo · up to 15 MB'
                }
                onPress={() => pickFile('file')}
              />
            )}
            {taskId === 'lep-via-survey' ? (
              <ILText role="bodySm" color={G.meta} style={{ marginTop: 8, fontSize: 12, lineHeight: 17 }}>
                Your report stays on this task. Your photograph before Day 1 is a separate upload task.
              </ILText>
            ) : null}
                        <SubmittedFilesList
              submission={getTaskSubmission(programId, taskId)}
              navigation={navigation}
              title={task.title}
              onRemove={canRemoveFiles ? removeFile : null}
              removing={removingUrl}
            />
            {pending.map((it) => (
              <ChosenChip
                key={it.id}
                label={chosenLabel(it.picked)}
                picked={it.picked}
                disabled={syncing}
                onRemove={() => unpick(it.id)}
                progress={it.status === 'uploading' ? it.pct || 0 : it.status === 'ready' ? 100 : null}
                status={
                  it.status === 'uploading'
                    ? { text: `Uploading ${it.pct || 0}%` }
                    : it.status === 'ready'
                      ? { text: 'Uploaded ✓ — tap Submit to add it' }
                      : { text: 'Upload stopped — Submit will try again', error: true }
                }
              />
            ))}
          </View>
        ) : null}

        {type === TASK_TYPES.EDITABLE_TEMPLATE && !bmSteps ? (
          <EditableTemplateForm
            templateId={task.templateId}
            form={form}
            setForm={setForm}
            promisesPdfRead={isPromisesTask ? promisesPdfRead : true}
            onOpenPromisesPdf={openPromisesPdf}
            promisesPdfLabel={taskForFiles?.readingDocument?.label}
            onMarkPromisesRead={isPromisesTask ? markPromisesRead : undefined}
            promisesPdfAvailable={isPromisesTask ? promisesPdfAvailable : false}
            onInputFocus={scrollOnFocus}
            taskId={taskId}
            videoUri={isBmStitchPracticeTask ? videoUri : ''}
            videoPoster={isBmStitchPracticeTask ? videoPoster : null}
            syncing={syncing}
            watchMax={watchMax}
            watchUntracked={watchUntracked}
            onWatchStart={() => setWatchStarted(true)}
            onWatchProgress={(f) => setWatchMax((m) => Math.max(m || 0, f))}
            onMarkWatched={() => setWatchMax(1)}
            onFormSubmit={attemptSubmit}
            onBack={() => navigation.goBack()}
          />
        ) : null}

        {/* 100BM practice screens draw edge to edge (no page padding), so this block brings its own:
            the review card and Previous / Next task sit inside the margins, as on LEP tasks. */}
        <View style={{ marginTop: 22, paddingHorizontal: isBmStitchPracticeTask ? 16 : 0 }}>
          {showReviewBanner ? (
            <TaskReviewStatusBanner
              review={displayReview || 'submitted'}
              programId={programId}
              taskId={taskId}
            />
          ) : null}
          <ReviewCard state={displayReview} sub={submission} />

          {canAddAnotherFile ? (
            <>
              {picked ? (
                <View style={{ marginBottom: 12 }}>
                  <UploadProgressButton
                    label={uploadCta.label}
                    progress={uploadCta.progress}
                    done={uploadCta.done}
                    busy={syncing}
                    disabled={syncing}
                    onPress={submit}
                  />
                </View>
              ) : null}
              <TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} />
              {displayReview === 'submitted' ? (
                <Pressable
                  onPress={() => setEditing(true)}
                  accessibilityRole="button"
                  style={{
                    marginTop: 12,
                    borderRadius: 999,
                    paddingVertical: 14,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: G.line,
                    backgroundColor: G.white,
                  }}
                >
                  <ILText role="label" color={G.ink}>
                    Edit and resubmit
                  </ILText>
                </Pressable>
              ) : null}
            </>
          ) : null}

          {done && !editing && !canAddAnotherFile && isErrcTask ? (
            <>
              <TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} />
              {displayReview === 'submitted' ? (
                <Pressable
                  onPress={() => setEditing(true)}
                  accessibilityRole="button"
                  style={{
                    marginTop: 12,
                    borderRadius: 999,
                    paddingVertical: 14,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: G.line,
                    backgroundColor: G.white,
                  }}
                >
                  <ILText role="label" color={G.ink}>
                    Edit and resubmit
                  </ILText>
                </Pressable>
              ) : null}
            </>
          ) : null}

          {done && !editing && !canAddAnotherFile && !isErrcTask ? (
            <>
              <TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} />
              {displayReview === 'submitted' && type !== TASK_TYPES.WATCH_ONLY ? (
                <Pressable
                  onPress={() => setEditing(true)}
                  accessibilityRole="button"
                  style={{
                    marginTop: 12,
                    borderRadius: 999,
                    paddingVertical: 14,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: G.line,
                    backgroundColor: G.white,
                  }}
                >
                  <ILText role="label" color={G.ink}>
                    Edit and resubmit
                  </ILText>
                </Pressable>
              ) : null}
            </>
          ) : null}

          {!done || editing ? (
            <>
              {/* 100BM practice screens submit from inside the form; Previous / Next task sit under it
                  even before submitting, so she can move on (or back) without the old header "Skip". */}
              {isBmStitchPracticeTask ? (
                <TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} marginTop={4} />
              ) : null}
              {!canAddAnotherFile ? (
                isUploadTask && picked ? (
                  <UploadProgressButton
                    label={uploadCta.label}
                    progress={uploadCta.progress}
                    done={uploadCta.done}
                    busy={syncing}
                    disabled={syncing}
                    onPress={submit}
                  />
                ) : task?.formUrl || quizId || isBmStitchPracticeTask ? null : (
                  <View style={{ opacity: ready && !syncing ? 1 : 0.45 }}>
                    <RedCta
                      label={syncing ? 'Saving…' : cta}
                      onPress={syncing ? undefined : attemptSubmit}
                    />
                  </View>
                )
              ) : null}
              {/* Every 100BM task: move on or back without submitting first. */}
              {programId === PROGRAMS.BM100 && !isBmStitchPracticeTask ? (
                <TaskNavButtons prev={prev} next={next} onPrev={goPrev} onNext={goNext} marginTop={12} />
              ) : null}
              {done && isErrcTask && programId !== PROGRAMS.BM100 ? (
                <TaskNavButtons
                  prev={prev}
                  next={next}
                  onPrev={goPrev}
                  onNext={goNext}
                  marginTop={12}
                />
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
