import {
  classifyDeadlineBucket,
  diffCalendarDays,
  getLocalTodayIsoDate,
  resolveDeadlineDisplayState,
  type DeadlineBucket,
  type DeadlineDisplayState,
  type DeadlineRecord,
  type NoticeCategory,
  type NoticeMode,
} from "@noticelens/shared";

export interface SampleNoticeItem {
  noticeId: string;
  title: string;
  category: NoticeCategory;
  organizer: string;
  summary: string;
  eventStart: string | null;
  eventEnd: string | null;
  registrationDeadline: string | null;
  venue: string | null;
  mode: NoticeMode;
  eligibility: string[];
  requiredActions: string[];
  isNew: boolean;
  defaultSaved: boolean;
  uncertaintyNote: string | null;
  sampleMatchReason: string | null;
  isSample: true;
}

export interface SampleDeadlineView {
  record: DeadlineRecord;
  noticeTitle: string;
  organizer: string;
  category: NoticeCategory;
  displayState: DeadlineDisplayState;
  bucket: DeadlineBucket;
}

export interface SampleStudentProfile {
  displayName: string;
  major: string;
  studyYear: number;
  interests: string[];
}

export const SAMPLE_STUDENT_PROFILE: SampleStudentProfile = {
  displayName: "Demo Student",
  major: "Computer Science and Engineering",
  studyYear: 2,
  interests: ["hackathons", "internships", "workshops"],
};

function addDaysToIsoDate(baseIsoDate: string, deltaDays: number): string {
  const [yearStr, monthStr, dayStr] = baseIsoDate.split("-");
  const utc = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr) + deltaDays),
  );
  const year = String(utc.getUTCFullYear()).padStart(4, "0");
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate: string | null): string {
  if (!isoDate) {
    return "Not specified in notice";
  }
  const [yearStr, monthStr, dayStr] = isoDate.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthName = months[month - 1] ?? monthStr;
  return `${monthName} ${day}, ${year}`;
}

export function getSampleNotices(referenceDate: string = getLocalTodayIsoDate()): SampleNoticeItem[] {
  return [
    {
      noticeId: "sample_ntc_01",
      title: "Campus Innovation Challenge 2026",
      category: "hackathon",
      organizer: "Student Innovation Cell",
      summary:
        "36-hour inter-university product buildathon focused on campus sustainability, ed-tech, and developer tools.",
      eventStart: addDaysToIsoDate(referenceDate, 11),
      eventEnd: addDaysToIsoDate(referenceDate, 12),
      registrationDeadline: addDaysToIsoDate(referenceDate, 4),
      venue: "Block 34 Auditorium, Main Campus",
      mode: "in_person",
      eligibility: [
        "Full-time undergraduate and postgraduate students",
        "Teams of 2 to 4 members",
      ],
      requiredActions: ["Submit team abstract and GitHub handles via the registration form"],
      isNew: true,
      defaultSaved: true,
      uncertaintyNote: null,
      sampleMatchReason: "Matches sample interest 'hackathons' and engineering student eligibility.",
      isSample: true,
    },
    {
      noticeId: "sample_ntc_02",
      title: "Summer Software Engineering Internship Drive",
      category: "internship",
      organizer: "Career Services & Placement Cell",
      summary:
        "On-campus and hybrid summer internship selection process for product engineering and cloud infrastructure roles.",
      eventStart: addDaysToIsoDate(referenceDate, 9),
      eventEnd: null,
      registrationDeadline: addDaysToIsoDate(referenceDate, 2),
      venue: "Placement Seminar Hall & Assessment Portal",
      mode: "hybrid",
      eligibility: [
        "B.Tech / M.Tech CSE, IT, and ECE students",
        "Minimum 7.0 CGPA with no active backlogs",
      ],
      requiredActions: ["Upload updated single-page resume and complete profile verification"],
      isNew: true,
      defaultSaved: true,
      uncertaintyNote: "Interview slot schedule will be announced after shortlisting.",
      sampleMatchReason:
        "Matches sample major 'Computer Science and Engineering' and interest 'internships'.",
      isSample: true,
    },
    {
      noticeId: "sample_ntc_03",
      title: "Applied Cloud & Distributed Systems Workshop",
      category: "workshop",
      organizer: "ACM Student Chapter",
      summary:
        "Hands-on technical workshop covering serverless APIs, observability, and resilient queue patterns.",
      eventStart: addDaysToIsoDate(referenceDate, 14),
      eventEnd: addDaysToIsoDate(referenceDate, 14),
      registrationDeadline: addDaysToIsoDate(referenceDate, 10),
      venue: "Engineering Lab 204",
      mode: "in_person",
      eligibility: ["Open to all engineering years; bring a laptop with Node.js installed"],
      requiredActions: ["Reserve a lab seat before capacity fills"],
      isNew: true,
      defaultSaved: false,
      uncertaintyNote: null,
      sampleMatchReason: "Matches sample interest 'workshops' and technical skill track.",
      isSample: true,
    },
    {
      noticeId: "sample_ntc_04",
      title: "Merit-Cum-Means STEM Scholarship Renewal",
      category: "scholarship",
      organizer: "Office of Student Welfare",
      summary:
        "Annual tuition assistance renewal window for continuing undergraduate science and engineering scholars.",
      eventStart: null,
      eventEnd: null,
      registrationDeadline: addDaysToIsoDate(referenceDate, 18),
      venue: "University Scholarship Portal",
      mode: "online",
      eligibility: [
        "Continuing full-time undergraduate students with CGPA >= 8.0",
        "Supporting income verification documents required",
      ],
      requiredActions: ["Submit income certificate and previous semester grade sheet"],
      isNew: false,
      defaultSaved: false,
      uncertaintyNote: "Disbursement date is subject to committee review.",
      sampleMatchReason: null,
      isSample: true,
    },
    {
      noticeId: "sample_ntc_05",
      title: "Autonomous Robotics Design Showcase",
      category: "competition",
      organizer: "Robotics & Mechatronics Society",
      summary:
        "Inter-departmental rover navigation and sensor-fusion challenge open to cross-disciplinary student teams.",
      eventStart: addDaysToIsoDate(referenceDate, 32),
      eventEnd: addDaysToIsoDate(referenceDate, 33),
      registrationDeadline: addDaysToIsoDate(referenceDate, 24),
      venue: "Central Innovation Arena",
      mode: "in_person",
      eligibility: ["Registered campus teams of 3 to 5 students"],
      requiredActions: ["Submit bill of materials and safety checklist"],
      isNew: false,
      defaultSaved: false,
      uncertaintyNote: null,
      sampleMatchReason: null,
      isSample: true,
    },
    {
      noticeId: "sample_ntc_06",
      title: "End-Semester Capstone Review Guidelines Circular",
      category: "academic",
      organizer: "Office of the Dean — Academics",
      summary:
        "Formatting standards, panel evaluation rubric, and attendance instructions for semester capstone evaluations.",
      eventStart: addDaysToIsoDate(referenceDate, 16),
      eventEnd: null,
      registrationDeadline: null,
      venue: "Department Seminar Rooms",
      mode: "in_person",
      eligibility: ["Final-year capstone project teams"],
      requiredActions: ["Confirm panel slot with department project coordinator"],
      isNew: false,
      defaultSaved: false,
      uncertaintyNote: "Report submission date varies by department and is not specified here.",
      sampleMatchReason: null,
      isSample: true,
    },
  ];
}

export function getSampleDeadlines(
  notices: readonly SampleNoticeItem[],
  referenceDate: string = getLocalTodayIsoDate(),
): SampleDeadlineView[] {
  const items: SampleDeadlineView[] = notices.map((notice) => {
    const record: DeadlineRecord = {
      deadlineId: `sample_ddl_${notice.noticeId}`,
      userId: "usr_demo_sample",
      noticeId: notice.noticeId,
      label: notice.registrationDeadline ? "Registration deadline" : "Date not specified",
      date: notice.registrationDeadline,
      datePrecision: notice.registrationDeadline ? "day" : "unknown",
      timezone: null,
      status: "active",
      createdAt: `${referenceDate}T08:00:00Z`,
    };

    const bucket = classifyDeadlineBucket(record.date, referenceDate);
    const displayState = resolveDeadlineDisplayState(record, referenceDate);

    return {
      record,
      noticeTitle: notice.title,
      organizer: notice.organizer,
      category: notice.category,
      displayState,
      bucket,
    };
  });

  return items.sort((a, b) => {
    if (a.record.date === null && b.record.date === null) return 0;
    if (a.record.date === null) return 1;
    if (b.record.date === null) return -1;
    return diffCalendarDays(a.record.date, b.record.date);
  });
}
