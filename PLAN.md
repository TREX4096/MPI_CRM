# MPI Academic & Outcome-Based Education ERP

## Master Product, UX, Architecture, Database, Delivery and Deployment Plan

**Institution:** Magadh Professional Institute (MPI)\
**Official website:** https://mpipatna.com/\
**Initial programmes:** BBA, BCA and PGDM\
**Application type:** Responsive, role-based academic management and
Outcome-Based Education (OBE) ERP\
**Initial deployment target:** Supabase Free + Vercel\
**Database:** Supabase PostgreSQL\
**ORM:** Prisma\
**Frontend:** Next.js App Router + TypeScript\
**Document status:** Project implementation plan; syllabus, policies,
logo assets and final business rules must be confirmed by MPI.

------------------------------------------------------------------------

# 1. Executive Summary

Build a secure, attractive, maintainable web application for Magadh
Professional Institute that connects institutional administrators,
academic administrators, OBE administrators, Principal, HODs, faculty
and students.

The application will manage the academic lifecycle:

1.  Institution and department setup.
2.  Academic years and sessions.
3.  Programmes, semesters, sections and subjects.
4.  Faculty allocation and student enrolment.
5.  Course Outcomes (CO), Programme Outcomes (PO) and Programme Specific
    Outcomes (PSO).
6.  CO-PO/PSO articulation mapping.
7.  Lesson plans, attendance, assignments and assessments.
8.  Question-wise CO and Bloom's Taxonomy mapping.
9.  Student marks and assessment records.
10. Direct and indirect attainment calculations.
11. Justification, proposed improvement plans and completion evidence.
12. Course files, semester reports and PDF/Excel exports.
13. Audit logs, approvals and institutional dashboards.

This is not to be a static dashboard. Every screen must be connected to
real application data, protected by server-side permissions and covered
by validation and tests.

The initial implementation should be a separate application, for example
`erp.mpipatna.com`, while keeping the architecture ready for future
integration with existing MPI website services and portals.

## 1.1 Confirmed project direction

-   Use MPI's official brand identity.
-   Use the official website as the brand reference:
    https://mpipatna.com/
-   Use the original MPI logo supplied/linked by the institution.
-   Start with Supabase Free for development and early testing.
-   Use Prisma to model and migrate the PostgreSQL database.
-   Use Next.js and TypeScript for the application.
-   Use Vercel as the initial application host, subject to account and
    plan suitability.
-   Initially provision three separate administrative accounts with
    different permissions.
-   Make all major pages interconnected.
-   Include proper loading, error, empty and success states.
-   Include a visible in-app back action on inner pages, while
    preserving browser history.
-   Prefer visual UI patterns over text-heavy pages.
-   Build BBA, BCA and PGDM as initial programme records, but do not
    invent their official subject lists or outcomes.

## 1.2 Important distinction

This document defines the proposed product and technical plan. It does
not claim that MPI's official syllabus, CO/PO definitions, assessment
weightages, attainment thresholds, approval policies or exact logo
colour values have already been verified.

Those must be imported or approved by MPI before official reports are
generated.

------------------------------------------------------------------------

# 2. Product Goals and Success Criteria

## 2.1 Product goals

-   One source of truth for academic records.
-   Clear teacher-student academic workflows.
-   Reusable programme and semester structure.
-   Traceable CO-PO/PSO mapping.
-   Transparent, reproducible attainment calculations.
-   Faster preparation of course files and OBE documentation.
-   Role-specific dashboards.
-   Reliable academic history across sessions.
-   Secure access to student and assessment information.
-   A polished experience on desktop, tablet and mobile.

## 2.2 Success criteria

The system is ready for a controlled pilot when:

-   The three administrator roles can sign in and see only permitted
    functions.
-   Academic admins can create sessions, programmes, semesters and
    subjects.
-   Faculty can access only assigned subjects and authorized student
    records.
-   Students can access only their own permitted academic information.
-   CO, PO and PSO records can be created, versioned and approved.
-   CO-PO mapping can be entered and exported.
-   Assessments and questions can be mapped to COs.
-   Marks can be entered, validated and audited.
-   CO and PO calculations pass independently verified test cases.
-   PDF reports are generated from actual saved records.
-   Navigation, back buttons, loading states and error handling work.
-   Database migrations and backup/restore procedures are documented.
-   The application is deployed to a test environment with secrets
    protected.

------------------------------------------------------------------------

# 3. Scope

## 3.1 In scope for the initial product

### Institutional administration

-   Institution profile and branding.
-   Departments.
-   Academic years and sessions.
-   Programmes.
-   Semester structure.
-   Classes and sections.
-   Subjects and credits.
-   Faculty records.
-   Student records.
-   Enrolments and subject allocations.
-   Role and permission management.

### Academic operations

-   Timetables (initially basic, expandable).
-   Attendance.
-   Study materials.
-   Assignments.
-   Question bank.
-   Internal assessments.
-   External assessment marks entry where authorized.
-   Practical, project and viva assessment records.
-   Student performance views.

### OBE

-   CO, PO and PSO management.
-   Bloom's Taxonomy.
-   CO-PO and CO-PSO mapping.
-   Programme articulation matrix.
-   Assessment-to-CO mapping.
-   Direct attainment.
-   Indirect attainment.
-   Final attainment according to approved policy.
-   Justification.
-   Proposed planning.
-   Completion evidence and approval.

### Reporting

-   Course Outcome Detail.
-   CO-PO/PSO Mapping Matrix.
-   CO attainment.
-   PO attainment.
-   PSO attainment.
-   Bloom's Taxonomy analysis.
-   Question-wise marks.
-   Assignment marks.
-   Direct and indirect attainment.
-   Course file.
-   Semester OBE report.
-   Programme OBE report.
-   Faculty and student performance reports.

### Platform operations

-   Notifications.
-   Audit logs.
-   Secure file storage.
-   Search, filters and exports.
-   User activation/deactivation.
-   Basic system settings.

## 3.2 Out of scope unless separately approved

-   Fee collection and accounting.
-   Payroll.
-   Hostel management.
-   Transport management.
-   Library circulation.
-   Biometric hardware integration.
-   Full Learning Management System with video streaming.
-   Native Android/iOS applications.
-   Public student registration.
-   Automated university result fetching.
-   Integration with existing MPI portals before their APIs and data
    structures are reviewed.

The architecture should allow these to be added later without forcing
them into the first release.

------------------------------------------------------------------------

# 4. Branding and Design System

## 4.1 Brand source

Official website: https://mpipatna.com/\
Official logo asset previously identified:
https://mpipatna.com/assets/images/mpi.webp

Claude Code must inspect the current official website and supplied logo
asset before finalizing the visual system. If the asset URL changes or
fails, ask for the logo file rather than inventing a replacement.

## 4.2 Brand implementation

-   Use the exact official institution name and logo approved by MPI.
-   Preserve logo proportions; never stretch or recolour the original
    logo without permission.
-   Sample actual colours from the logo and website.
-   Store approved brand colours as design tokens.
-   Use the same identity on login, dashboard, PDF reports and print
    layouts.

Previously observed approximate palette for initial exploration only:

-   Burgundy: `#70143E`
-   Gold: `#D5AE50`
-   Green: `#168044`
-   White: `#FFFFFF`
-   Neutral background: `#F7F7F9`
-   Dark text: `#25232A`

These are provisional approximations, not verified CSS brand values.
Sample and approve the actual values before release.

## 4.3 UI/UX references

Use these as component and layout inspiration, not as a design to copy
blindly:

-   https://ui.shadcn.com/blocks/dashboard
-   https://ui.shadcn.com/blocks
-   https://ui.shadcn.com/docs/components/sidebar

Use shadcn/ui as the primary component foundation.

## 4.4 Visual direction

Create a premium, modern university ERP:

-   Burgundy primary navigation/sidebar.
-   White or very light neutral content canvas.
-   Gold used sparingly for emphasis.
-   Green for success/completion states.
-   Compact sticky top bar.
-   Collapsible desktop sidebar.
-   Mobile drawer navigation.
-   Breadcrumbs.
-   Clear page titles and concise descriptions.
-   Consistent tables, cards, forms and dialogs.
-   Searchable select controls.
-   Charts for attainment and progress.
-   Helpful empty states.
-   Skeleton loading states.
-   Toast notifications.
-   Responsive layouts.

Avoid: - Long text-heavy dashboards. - Oversized headings. - Excessive
decorative gradients. - Too many colours in one chart. - Decorative
buttons that do nothing. - Fake statistics presented as live data. -
Screens that are only mockups without backend integration.

## 4.5 Design tokens

Create a central theme with: - Brand primary, secondary and accent
colours. - Background and surface colours. - Text and muted text
colours. - Success, warning, danger and information colours. - Border
radius scale. - Spacing scale. - Typography scale. - Shadow tokens. -
Chart palette.

All modules must use the same tokens. Do not hardcode inconsistent
colours page by page.

## 4.6 Dashboard layout

Recommended desktop layout:

1.  Left collapsible sidebar.
2.  Top bar with page title/breadcrumb, global search, session selector,
    notifications and user menu.
3.  Main content with concise KPI cards.
4.  Main charts and data visualizations.
5.  Pending approvals and recent activity.
6.  Quick actions.

Recommended mobile layout:

-   Sidebar becomes a drawer.
-   Top bar remains compact.
-   KPI cards become a two-column or one-column grid.
-   Tables become responsive cards or horizontally scrollable tables.
-   Forms use full-width controls.
-   Important actions remain easy to reach.

------------------------------------------------------------------------

# 5. User Roles and Permission Model

Use permission-based access control, not just role-based conditional
rendering.

## 5.1 Initial administrative accounts

Create three separate administrative users through a secure
bootstrap/seed process. Do not commit real passwords to Git.

### A. Super Admin

Full platform control:

-   Manage users and administrator accounts.
-   Manage roles and permissions.
-   Manage institution settings.
-   Manage departments and programmes.
-   Manage academic sessions and semesters.
-   Manage faculty and students.
-   Manage all OBE configuration.
-   Manage assessment settings.
-   View all reports.
-   View audit logs.
-   Manage storage settings and system configuration.
-   Perform authorized exports.

### B. Academic Admin

Academic operations:

-   Manage academic years and sessions.
-   Manage departments and programmes if granted.
-   Manage semesters and subjects.
-   Manage faculty and student records.
-   Manage enrolments and faculty allocations.
-   Manage academic calendar.
-   Manage attendance and examinations.
-   Review academic submissions.
-   View academic reports.

Cannot change Super Admin credentials, system secrets or global security
configuration.

### C. OBE Admin

OBE operations:

-   Manage CO, PO and PSO.
-   Manage Bloom levels and mapping.
-   Manage articulation matrices.
-   Configure attainment policy drafts.
-   Review course outcome submissions.
-   Review CO/PO/PSO attainment.
-   Manage justification and proposed planning.
-   Approve OBE records where permission is granted.
-   Generate OBE reports.

Cannot manage global system secrets or unrestricted user permissions.

## 5.2 Additional roles

### Principal

-   Institution-wide read access to academic dashboards.
-   Review and approve designated academic/OBE submissions.
-   Access approved institution-wide reports.
-   View audit summaries where authorized.

### HOD

-   Access assigned department.
-   Review faculty and subject allocations.
-   Review CO/PO data.
-   Approve department-level submissions.
-   Monitor attainment and improvement plans.

### Faculty

-   Access assigned subjects and sections.
-   Manage lesson plans and course materials.
-   Manage permitted assessments.
-   Enter marks.
-   Record attendance.
-   Map questions to COs.
-   Review own subject attainment.
-   Submit course files and improvement plans.

### Student

-   View own profile and enrolments.
-   View own attendance.
-   Access authorized materials.
-   Submit assignments.
-   View released marks and results.
-   Submit feedback.
-   View permitted CO-wise progress.

## 5.3 Permission implementation

Create permissions such as:

-   `users.read`
-   `users.create`
-   `users.update`
-   `users.deactivate`
-   `academic.sessions.manage`
-   `academic.programmes.manage`
-   `academic.subjects.manage`
-   `faculty.assign`
-   `students.read_department`
-   `attendance.mark`
-   `attendance.approve_correction`
-   `assessment.create`
-   `marks.enter`
-   `marks.publish`
-   `obe.co.manage`
-   `obe.po.manage`
-   `obe.mapping.manage`
-   `obe.attainment.calculate`
-   `obe.attainment.approve`
-   `reports.generate`
-   `audit.read`

Every protected server action and API route must validate the signed-in
user and required permission.

Do not rely on hidden menu items for security.

------------------------------------------------------------------------

# 6. Information Architecture and Navigation

Use a persistent sidebar with grouped, collapsible sections.

## 6.1 Main navigation

1.  Dashboard
2.  Academic Management
3.  Inventory
4.  Evaluation
5.  PO-CO Attainment
6.  Teacher & Student
7.  Attendance
8.  Feedback
9.  Reports
10. Notifications
11. Settings
12. Audit Logs

Show only the modules a user is permitted to access.

## 6.2 Academic Management

-   Institution Profile
-   Departments
-   Academic Years
-   Academic Sessions
-   Programmes
-   Semester Management
-   Classes and Sections
-   Subject Management
-   Faculty Management
-   Student Management
-   Student Enrolments
-   Faculty Allocation
-   Academic Calendar

## 6.3 Inventory

-   Study Materials
-   Question Bank
-   Assignment Resources
-   Practical/Lab Resources
-   Course Documents

## 6.4 Evaluation

-   Assessment Categories
-   Examination Schedule
-   Internal Examinations
-   External Marks Entry
-   Assignments
-   Quizzes
-   Practical Assessments
-   Projects
-   Viva
-   Question-wise Marks
-   Student Marks Entry
-   Result Analysis

## 6.5 PO-CO Attainment

-   Course Outcomes
-   Programme Outcomes
-   Programme Specific Outcomes
-   Bloom's Taxonomy
-   CO-PO Mapping
-   CO-PSO Mapping
-   Programme Articulation Matrix
-   Attainment Configuration
-   CO Direct Attainment
-   PO Direct Attainment
-   PSO Attainment
-   Indirect Attainment
-   Justification
-   Proposed Planning
-   Completion Reports

## 6.6 Reports

-   Course Outcome Detail
-   CO-PO Mapping Matrix
-   CO Attainment
-   PO Attainment
-   PSO Attainment
-   Bloom Analysis
-   Question-wise Marks
-   Assignment Marks
-   Course File
-   Faculty Report
-   Student Performance
-   Semester OBE Report
-   Programme OBE Report

------------------------------------------------------------------------

# 7. Navigation and Page Connectivity

This is a critical product requirement.

All modules must be interconnected through real entity relationships and
contextual links.

## 7.1 Example academic journey

Institution → Department → Programme → Academic Year → Session →
Semester → Subject → CO → CO-PO Mapping → Assessment → Marks →
Attainment → Report.

## 7.2 Example faculty journey

Faculty → Assigned Subjects → Subject Details → Enrolled Students →
Attendance/Assessment → Marks → CO Attainment → Course File.

## 7.3 Example student journey

Student → Programme → Semester → Subject → Attendance → Study Material →
Assignment → Marks → Released Results.

## 7.4 Back navigation

Every inner page must provide:

-   Visible back button.
-   Breadcrumb navigation.
-   Browser back support.
-   A safe fallback when no in-app history exists.
-   Preservation of useful filters and pagination when returning to a
    list.

Use a consistent navigation helper. Avoid using `history.back()` without
a fallback.

## 7.5 Page loading and state handling

Every data-driven page must implement:

-   Loading skeleton.
-   Empty state.
-   Error state with useful retry action.
-   Success notification.
-   Form validation.
-   Disabled/loading submit state.
-   Confirmation dialog for destructive actions.

Avoid full-page loading for small interactions where a local loading
indicator is sufficient.

------------------------------------------------------------------------

# 8. Academic Structure and Programme Setup

## 8.1 Initial programmes

Initial programme records:

-   BBA
-   BCA
-   PGDM

Do not automatically add MBA unless MPI confirms it.

The programme and semester structure must be configurable.

Initial proposed semester structure:

-   BBA: 6 semesters.
-   BCA: 6 semesters.
-   PGDM: configurable based on the approved curriculum.

The exact PGDM academic structure must be confirmed from MPI's approved
curriculum. Do not assume a university-style semester structure without
confirmation.

## 8.2 Programme fields

-   Programme code.
-   Programme name.
-   Programme type.
-   Department.
-   Duration.
-   Semester count or term structure.
-   Award/title.
-   Academic regulations.
-   Active status.
-   Applicable PO set.
-   Applicable PSO set.

## 8.3 Academic year and session

Support: - Academic year. - Session name. - Session start date. -
Session end date. - Admission year. - Semester/term. - Status: planned,
active, completed, archived.

Do not hardcode session names such as JAN-JUNE or JULY-DECEMBER. Allow
MPI to configure the institution's actual academic calendar.

## 8.4 Semester and subject

Every semester contains subjects.

Subject fields: - Subject code. - Subject name. - Programme. -
Semester/term. - Department. - Subject type. - Credits. - Lecture
hours. - Tutorial hours. - Practical hours. - Total contact hours. -
Faculty allocation. - Assessment plan. - CO set.

Subject types should be configurable, for example: - Core. - Elective. -
Ability enhancement. - Skill enhancement. - Practical. - Project. -
Internship.

Only use types that match MPI's actual curriculum.

## 8.5 Syllabus import

Support CSV/XLSX import with: - Preview. - Column mapping. -
Validation. - Duplicate detection. - Error report. - Confirmation before
import.

Do not invent actual subject names, codes, credits, COs or POs. Use
clearly marked demo data until official documents are supplied.

------------------------------------------------------------------------

# 9. Course Outcome Management

Each subject may have multiple Course Outcomes.

## 9.1 CO fields

-   CO ID.
-   CO code.
-   CO description.
-   Subject.
-   Programme.
-   Semester.
-   Academic year/session applicability.
-   Bloom's Taxonomy level.
-   Status.
-   Version.
-   Created by.
-   Approved by.
-   Approval date.

## 9.2 CO functions

-   Create.
-   View.
-   Edit.
-   Archive.
-   Duplicate into a new draft/version.
-   Bulk import.
-   Export.
-   Submit for approval.
-   Approve/reject.
-   View history.

Do not permanently delete COs that are referenced by published
assessments or attainment records. Use archival and versioning.

## 9.3 CO approval workflow

Draft → Submitted → Under Review → Approved or Rejected.

An approved CO version should be frozen for the relevant academic
offering. If it changes later, create a new version and preserve the
previous version used in historical calculations.

------------------------------------------------------------------------

# 10. PO and PSO Management

## 10.1 Programme Outcomes

POs belong to a programme and a defined version of the programme's
outcome framework.

Fields: - PO code. - PO description. - Programme. - Framework version. -
Effective academic session. - Status. - Approval details.

## 10.2 Programme Specific Outcomes

PSOs are separately managed for each programme.

Fields: - PSO code. - PSO description. - Programme. - Framework
version. - Effective session. - Status. - Approval details.

Do not reuse the same PO/PSO descriptions across BBA, BCA and PGDM
unless the institution formally approves that framework.

------------------------------------------------------------------------

# 11. CO-PO and CO-PSO Mapping

## 11.1 Mapping levels

-   0 = No correlation.
-   1 = Low correlation.
-   2 = Medium correlation.
-   3 = High correlation.

## 11.2 Matrix interface

Rows: - CO1, CO2, CO3, etc.

Columns: - PO1, PO2, PO3, etc. - PSO1, PSO2, etc., in a separate or
clearly labelled matrix.

Use coloured cell indicators with accessible text labels. Do not rely on
colour alone.

## 11.3 Mapping controls

-   Add/edit individual cells.
-   Keyboard-friendly selection.
-   Bulk mapping.
-   Copy mapping from a previous approved version.
-   Validate.
-   Save draft.
-   Submit.
-   Approve/reject.
-   View history.
-   Export PDF/Excel.

## 11.4 Validation

-   Mapping value must be 0, 1, 2 or 3.
-   Prevent duplicate mappings for the same CO and outcome version.
-   Show unmapped COs.
-   Show POs/PSOs without contributing mappings.
-   Require review before approval.

------------------------------------------------------------------------

# 12. Assessment and Question Bank

## 12.1 Assessment categories

Configurable categories may include: - Internal examination. - External
examination. - Class test. - Assignment. - Quiz. - Practical. -
Project. - Viva. - Presentation. - Other approved assessment.

## 12.2 Assessment fields

-   Assessment name.
-   Assessment category.
-   Subject offering.
-   Maximum marks.
-   Passing marks.
-   Assessment date.
-   Weightage.
-   Applicable COs.
-   Status.
-   Created by.
-   Approval/publishing state.

## 12.3 Question bank

Question fields: - Question code. - Question text. - Question type. -
Maximum marks. - Subject. - CO mapping. - Bloom level. - Difficulty
(optional). - Attachment (optional). - Created by.

Question-to-CO mapping must be many-to-many where an
institution-approved question genuinely assesses more than one CO. If
split marks are required, store the allocation explicitly and validate
that allocated marks do not exceed question marks.

## 12.4 Marks entry

-   Student.
-   Assessment.
-   Question.
-   Marks obtained.
-   Maximum marks.
-   Attendance/status: present, absent, exempted, not assessed, etc.
-   Evaluator.
-   Entry timestamp.
-   Correction reason, if changed after submission.

Validate: - Marks cannot be negative. - Marks cannot exceed maximum. -
Student must be enrolled in the relevant subject offering. - Only
authorized users can enter or modify marks. - Published marks require a
controlled correction workflow.

------------------------------------------------------------------------

# 13. Attendance

Implement: - Subject-wise attendance. - Date-wise attendance. -
Class/section attendance. - Student attendance history. - Faculty
attendance entry. - Correction request. - HOD approval. - Attendance
percentage. - Low attendance alerts.

Attendance states must be configurable and must not be conflated with
marks assessment status.

Keep an audit trail for attendance changes.

------------------------------------------------------------------------

# 14. CO Attainment Engine

The calculation engine must be a reusable, server-side module with unit
tests.

Do not place calculation logic directly inside UI components.

## 14.1 Configurable policy

Create versioned attainment configurations per programme/session or
approved academic policy.

Configuration fields: - Assessment component weights. - CO target marks
or achievement criteria. - Student achievement threshold. - Attainment
level boundaries. - Absent/exempted/not-assessed treatment. - Minimum
participation rules. - Rounding policy. - Direct/indirect weightages. -
Effective date/session. - Approved by.

## 14.2 Illustrative student achievement calculation

For a CO:

`CO Achievement % = (Eligible students meeting the approved CO target / Eligible assessed students) × 100`

Illustrative thresholds only:

-   70% or above: Level 3.
-   60% to below 70%: Level 2.
-   50% to below 60%: Level 1.
-   Below 50%: Level 0.

These are examples, not MPI-approved rules.

## 14.3 Assessment contribution

An illustrative assessment distribution:

-   Internal examination: 20%.
-   Assignment: 10%.
-   Quiz: 10%.
-   External examination: 60%.

Total: 100%.

Do not force this distribution. The policy administrator must configure
the approved weights.

The engine must only include assessment components that actually assess
the relevant CO. Define how missing components and unassessed students
are treated.

## 14.4 Calculation reproducibility

For every calculation store: - Input record identifiers. - Source
assessment versions. - Marks dataset/version. - CO version. - Mapping
version. - Attainment policy version. - Formula version. - Calculation
timestamp. - Calculated result. - Calculated by. - Approval state.

If source data changes, mark the previous result as stale and require
recalculation. Never silently overwrite a published attainment record.

------------------------------------------------------------------------

# 15. PO and PSO Attainment

## 15.1 Illustrative mapping-weighted formula

For PO j:

`PO_j = SUM(CO_i × M_ij) / SUM(M_ij)`

Where: - `CO_i` is the relevant CO attainment value. - `M_ij` is the
approved mapping strength between CO i and PO j.

Only approved, non-zero mappings contribute.

## 15.2 Programme-level aggregation

A programme-level PO result must be based on an approved aggregation
policy.

Possible factors include: - Subject credits. - Subject contribution
weights. - Programme curriculum structure. - Applicable course
offerings. - Approved CO-to-PO mapping.

Do not simply average all subject PO results without an approved policy.

## 15.3 Direct and indirect attainment

Support: - Direct attainment. - Indirect attainment. - Final attainment.

Illustrative final calculation:

`Final PO = 0.80 × Direct PO + 0.20 × Indirect PO`

The 80/20 split is an example only. MPI must approve the actual policy.

The UI must show the formula and weights used in every official report.

------------------------------------------------------------------------

# 16. Feedback and Indirect Assessment

Create configurable survey tools:

-   Course exit survey.
-   Programme exit survey.
-   Student feedback.
-   Alumni feedback.
-   Employer feedback.
-   Faculty feedback, if required.

Support: - Question types. - Rating scales. - Optional text responses. -
Anonymous or identified response settings. - Response windows. - Outcome
mapping. - Response validation. - Survey analytics.

Do not claim a survey result represents a specific CO/PO unless the
survey question has been explicitly mapped and the calculation policy
defines the conversion.

------------------------------------------------------------------------

# 17. Justification, Proposed Planning and Completion

## 17.1 Justification

Fields: - Programme. - Academic session. - Semester. - Subject. -
CO/PO/PSO. - Attainment result. - Gap/observation. - Reason. - Faculty
comments. - HOD comments. - Supporting files. - Status.

## 17.2 Proposed planning

Fields: - Linked attainment record. - Improvement objective. - Proposed
action. - Responsible person. - Target date. - Expected result. -
Resources required. - Status. - Approval details.

## 17.3 Completion report

Fields: - Linked improvement plan. - Action taken. - Implementation
date. - Completion status. - Evidence attachment. -
Outcome/observation. - HOD review. - Approval date.

Keep the link between an earlier attainment gap and its later
improvement action so the next semester can compare progress.

------------------------------------------------------------------------

# 18. Bloom's Taxonomy Analysis

Use the six levels:

1.  Remember.
2.  Understand.
3.  Apply.
4.  Analyse.
5.  Evaluate.
6.  Create.

For each subject and assessment show: - Number of questions per level. -
Marks allocated per level. - Percentage distribution. - Student
performance by level. - CO relationship. - Semester comparison.

Use compact bar charts, stacked charts and summary cards.

------------------------------------------------------------------------

# 19. Teacher Portal

## 19.1 Teacher dashboard

Show: - Assigned subjects. - Assigned classes/sections. - Total enrolled
students. - Attendance completion. - Pending assessment entry. - Pending
assignment evaluation. - CO completion. - Mapping approval status. -
Course file status. - Recent notifications.

## 19.2 Teacher actions

-   View assigned subjects.
-   View enrolled students.
-   Create lesson plans.
-   Upload course materials.
-   Create assignments.
-   Create quizzes.
-   Manage question bank.
-   Map questions to COs.
-   Enter marks.
-   Record attendance.
-   View student performance.
-   View CO attainment.
-   Add justification.
-   Create proposed planning.
-   Submit course file.
-   Submit reports for HOD review.

Faculty must only access assigned subjects and records allowed by their
permissions.

------------------------------------------------------------------------

# 20. Student Portal

## 20.1 Student dashboard

Show: - Current programme and semester. - Enrolled subjects. -
Attendance summary. - Upcoming assessments. - Pending assignments. -
Recent released marks. - Notifications. - Academic progress.

## 20.2 Student actions

-   View profile.
-   View timetable.
-   View subject list.
-   View attendance.
-   Download study materials.
-   Submit assignments.
-   View released marks.
-   View results.
-   View permitted CO-wise progress.
-   Submit feedback.
-   Receive notices.

Students must never modify official attendance, marks, CO, PO or
attainment records.

------------------------------------------------------------------------

# 21. Dashboards

## 21.1 Super Admin

-   Total students.
-   Total faculty.
-   Departments.
-   Programmes.
-   Active sessions.
-   Subjects.
-   User activity.
-   Recent logins.
-   System health indicators.
-   Recent audit events.

## 21.2 Academic Admin

-   Programme-wise students.
-   Semester-wise students.
-   Faculty allocation.
-   Subject allocation.
-   Attendance status.
-   Examination status.
-   Pending academic approvals.

## 21.3 OBE Admin

-   CO definition progress.
-   CO approval progress.
-   Mapping completion.
-   CO attainment status.
-   PO/PSO attainment status.
-   Subjects below target.
-   Pending justifications.
-   Proposed planning status.
-   Pending OBE approvals.

## 21.4 Principal and HOD

Show only relevant institutional or departmental information based on
permission.

Do not hardcode dashboard numbers. All operational statistics must come
from the database. Clearly label demo seed data.

------------------------------------------------------------------------

# 22. PDF and Export Engine

Generate branded PDF reports using real database records.

## 22.1 Report templates

1.  Course Outcome Detail.
2.  Programme Outcome Detail.
3.  Programme Specific Outcome Detail.
4.  CO-PO Mapping Matrix.
5.  CO-PSO Mapping Matrix.
6.  CO Attainment.
7.  PO Attainment.
8.  PSO Attainment.
9.  Bloom's Taxonomy Analysis.
10. Question-wise Marks.
11. Assignment Marks.
12. CO Direct Attainment.
13. PO Direct Attainment.
14. Indirect Attainment.
15. Justification.
16. Proposed Planning.
17. Completion Report.
18. Course File.
19. Semester OBE Report.
20. Programme OBE Report.
21. Faculty Academic Report.
22. Student Performance Report.

## 22.2 PDF design

Every official PDF should support: - MPI logo. - Approved institution
name and contact details. - Department. - Programme. - Academic
year/session. - Semester. - Subject. - Report title. - Tables. -
Formulas and weightages. - Charts where appropriate. - Result summary. -
Generation timestamp. - Report version. - Faculty signature space. - HOD
signature space. - Principal signature space where required.

## 22.3 PDF reliability

-   Generate on the server.
-   Validate user access before generation and download.
-   Use private storage for confidential reports.
-   Use signed download URLs.
-   Store report metadata.
-   Store source calculation/version references.
-   Prevent unauthorized report access.
-   Test page breaks, tables and charts.
-   Support print-friendly layouts.

## 22.4 Excel and CSV

Support exports for: - Student records. - Faculty records. - Subject
lists. - Marks. - Attendance. - CO/PO mapping. - Attainment data.

Use validation and permission checks on all imports and exports.

------------------------------------------------------------------------

# 23. Notifications

Implement an in-app notification centre.

Events: - New assignment. - Assignment due date. - Marks published. -
Attendance warning. - OBE submission requested. - Approval requested. -
Approval completed. - Academic notice. - Improvement plan due. - Report
generated.

Include: - Read/unread status. - Notification preferences. - Related
page link. - Creation timestamp.

------------------------------------------------------------------------

# 24. Audit Logs and Activity History

Record important events.

Audit fields: - User ID. - User role snapshot where appropriate. -
Action. - Module. - Entity type. - Entity ID. - Timestamp. -
Request/correlation ID. - Change summary. - Previous and new values for
sensitive updates where appropriate. - IP address and user-agent only
where legally and operationally appropriate.

Track: - Login success/failure. - Logout. - Account
activation/deactivation. - Role/permission changes. - Record
creation/update/archive. - Attendance changes. - Marks entry and
correction. - CO/PO/PSO changes. - Mapping changes. - Attainment
calculation. - Approval/rejection. - PDF generation. - Export/download
events where required.

Audit records must be append-only through normal application workflows.
Do not allow ordinary admins to edit or delete historical logs.

Avoid storing passwords, access tokens, full secrets or unnecessary
sensitive data in logs.

------------------------------------------------------------------------

# 25. Database Architecture with Prisma

Use a normalized relational schema with explicit relationships and
constraints.

## 25.1 Core models

### Identity and permissions

-   UserProfile
-   Role
-   Permission
-   RolePermission
-   UserRoleAssignment
-   UserDepartmentScope

### Institution and academics

-   Institution
-   Department
-   AcademicYear
-   AcademicSession
-   Programme
-   ProgrammeVersion
-   Semester
-   ClassSection
-   Subject
-   SubjectOffering
-   Student
-   Faculty
-   StudentEnrollment
-   FacultyAssignment

### OBE framework

-   OutcomeFrameworkVersion
-   CourseOutcome
-   ProgrammeOutcome
-   ProgrammeSpecificOutcome
-   BloomLevel
-   COPOMap
-   COPSOMap
-   Approval

### Assessment

-   AssessmentCategory
-   Assessment
-   AssessmentComponent
-   Question
-   QuestionOutcomeMapping
-   StudentAssessment
-   StudentQuestionMark
-   Assignment
-   AssignmentSubmission

### Attendance and learning

-   AttendanceSession
-   AttendanceRecord
-   StudyMaterial
-   LessonPlan
-   TimetableEntry

### Attainment

-   AttainmentPolicy
-   AttainmentPolicyVersion
-   COAttainmentResult
-   POAttainmentResult
-   PSOAttainmentResult
-   AttainmentCalculationRun
-   AttainmentSourceRecord

### Feedback

-   FeedbackForm
-   FeedbackQuestion
-   FeedbackOption
-   FeedbackResponse
-   FeedbackAnswer

### Improvement and approvals

-   Justification
-   ImprovementPlan
-   ImprovementAction
-   CompletionEvidence
-   ApprovalRequest
-   ApprovalEvent

### Platform

-   Notification
-   StoredFile
-   GeneratedReport
-   AuditLog
-   SystemSetting

## 25.2 Database design rules

-   Use UUID identifiers where appropriate.
-   Use explicit foreign keys.
-   Add unique constraints for academic codes within their correct
    scope.
-   Add indexes to frequently filtered foreign keys.
-   Use `createdAt` and `updatedAt`.
-   Use transactions for multi-record operations.
-   Use Decimal for marks, percentages and weighted calculations where
    precision matters.
-   Avoid floating-point arithmetic for official calculations.
-   Define safe delete/archive policies.
-   Preserve academic history.
-   Use versioned records for outcomes, mappings and attainment policy.
-   Store calculation provenance.
-   Avoid polymorphic relations without a clear, validated design.
-   Define timezone and date handling consistently.

## 25.3 Suggested uniqueness constraints

Examples: - Programme code unique within institution. - Subject code
unique within the applicable programme/curriculum scope. - Student
admission number unique within institution. - Faculty employee code
unique within institution. - CO code unique within a subject and outcome
version. - PO code unique within a programme and framework version. -
One mapping record per CO and PO/PSO version pair. - One attendance
record per student, attendance session and subject offering.

Confirm final constraints against MPI's actual academic processes.

## 25.4 Prisma migrations

-   Use `prisma migrate dev` for development.
-   Commit migration files.
-   Use `prisma migrate deploy` for deployment.
-   Use `prisma generate` as part of the appropriate build workflow.
-   Do not use `prisma db push` as the production schema deployment
    process.
-   Do not edit production schema manually without a migration plan.

------------------------------------------------------------------------

# 26. Authentication and Supabase Security

## 26.1 Authentication

Use Supabase Auth for identity.

The application profile and academic permissions should be linked to the
Supabase Auth user ID.

Implement: - Email/password login. - Password reset. - Session
persistence. - Secure sign-out. - Account activation/deactivation. -
Admin-created accounts. - No public admin registration.

Use the current recommended Supabase SSR integration for Next.js.
Validate sessions on the server and protect server actions and route
handlers.

## 26.2 Supabase Row Level Security

Enable RLS on tables accessible through Supabase client APIs.

Prefer server-side Prisma access for privileged academic business
operations.

If the browser accesses Supabase Storage: - Use private buckets for
protected files. - Define storage policies. - Validate
ownership/permissions. - Use signed URLs for temporary access.

Never expose: - Supabase service-role key. - Database password. - Prisma
connection strings. - Other server secrets.

## 26.3 Environment variables

Use environment-specific variables.

Example `.env.example`:

``` env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

DATABASE_URL=
DIRECT_URL=

SUPABASE_SERVICE_ROLE_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Use the currently recommended Supabase publishable key naming if the
project setup uses the newer key format.

The service-role key must only be available to trusted server-side code
and should not be added to client bundles.

`DATABASE_URL` should use the appropriate pooled connection for runtime
if required by the selected Prisma/Supabase setup.

`DIRECT_URL` should use the direct database connection for migrations
where supported.

Follow the current Prisma and Supabase documentation for the selected
Prisma version. Do not blindly copy connection parameters from an
outdated guide.

------------------------------------------------------------------------

# 27. Supabase Free Plan and Deployment Strategy

## 27.1 Initial environment

Use Supabase Free for: - Development. - Prototype. - Internal testing. -
Small controlled pilot, subject to plan limits and institutional
approval.

Be aware: - Free projects may pause after inactivity. - Free plans have
database, storage and bandwidth limits. - Free plans do not provide the
same backup and recovery guarantees as paid production plans.

Do not rely on the Free plan as the sole long-term store for critical
college records.

## 27.2 Recommended deployment architecture

-   GitHub: source control.
-   Vercel: Next.js hosting.
-   Supabase: PostgreSQL, Auth and Storage.
-   Prisma: schema, migrations and server-side ORM.

Flow:

Browser → Vercel-hosted Next.js → server-side application logic/Prisma →
Supabase PostgreSQL.

Supabase Auth manages identity. The application checks the authenticated
user and permissions before returning academic data.

## 27.3 Deployment steps

1.  Create a Supabase project.
2.  Select an appropriate region.
3.  Configure authentication settings.
4.  Obtain database connection details.
5.  Configure local environment variables.
6.  Initialize Prisma.
7.  Build the Prisma schema.
8.  Create and run development migrations.
9.  Seed non-sensitive demo data.
10. Create the three initial admin users through a secure bootstrap
    procedure.
11. Test locally.
12. Push source code to GitHub.
13. Connect the repository to Vercel.
14. Configure Vercel environment variables.
15. Configure production database connection.
16. Run committed Prisma migrations using `prisma migrate deploy`.
17. Build and deploy.
18. Test authentication and permissions.
19. Test PDF generation and storage access.
20. Configure the custom subdomain when DNS access is available.
21. Verify HTTPS.
22. Document backup and restore.

## 27.4 Production upgrade trigger

Before institution-wide live use, review: - Database storage. - Storage
requirements. - Bandwidth. - Number of users. - Database connection
limits. - Backup retention. - Recovery time requirements. - Support
requirements. - Availability requirements.

Upgrade Supabase and hosting as needed before relying on the application
for official records.

------------------------------------------------------------------------

# 28. File Storage

Use Supabase Storage for: - College logo. - Faculty documents. - Student
documents. - Study material. - Assignment submissions. - Course files. -
Supporting evidence. - Generated reports.

Use private buckets for personal and academic records.

Suggested buckets: - `public-brand-assets` - `study-materials` -
`student-documents` - `faculty-documents` - `assignment-submissions` -
`course-files` - `obe-reports`

Only the brand asset bucket should be public if MPI approves public
access to those assets.

For other buckets: - Enforce storage policies. - Validate file size. -
Validate MIME type and extension. - Use signed URLs. - Check role and
ownership before upload/download. - Store metadata in PostgreSQL. - Do
not trust client-provided filenames.

------------------------------------------------------------------------

# 29. Recommended Project Structure

``` text
mpi-erp/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── academic/
│   │   ├── inventory/
│   │   ├── evaluation/
│   │   ├── obe/
│   │   ├── faculty/
│   │   ├── students/
│   │   ├── attendance/
│   │   ├── feedback/
│   │   ├── reports/
│   │   ├── notifications/
│   │   ├── settings/
│   │   └── audit-logs/
│   ├── api/
│   └── layout.tsx
├── components/
│   ├── ui/
│   ├── layout/
│   ├── navigation/
│   ├── dashboard/
│   ├── tables/
│   ├── forms/
│   ├── charts/
│   ├── academic/
│   ├── obe/
│   └── reports/
├── lib/
│   ├── auth/
│   ├── permissions/
│   ├── prisma/
│   ├── supabase/
│   ├── validations/
│   ├── calculations/
│   ├── pdf/
│   ├── storage/
│   ├── logging/
│   └── utils/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── public/
│   └── branding/
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── deployment.md
│   ├── permissions.md
│   └── attainment-policy.md
├── .env.example
├── README.md
└── package.json
```

Claude Code may refine the structure as needed, but keep business logic
modular and avoid a monolithic application file.

------------------------------------------------------------------------

# 30. Development Phases and Deliverables

## Phase 0 --- Discovery and design

Deliverables: - Inspect MPI official website. - Confirm logo asset. -
Sample brand colours. - Confirm official programme list. - Review
supplied syllabus documents. - Confirm academic calendar. - Identify
approved OBE policies. - Produce UI wireframes. - Produce architecture
diagram. - Confirm data model.

Do not invent missing institutional information.

## Phase 1 --- Foundation

Build: - Next.js project. - TypeScript. - Tailwind and shadcn/ui. -
Brand design tokens. - Sidebar and top navigation. - Login and session
handling. - Supabase integration. - Prisma integration. - Three initial
admin roles. - Permission engine. - Audit logging foundation. -
Loading/error/empty states.

Acceptance: - Three admins can sign in. - Each sees different
permissions. - Unauthorized server requests are blocked. - Navigation
works.

## Phase 2 --- Academic Management

Build: - Institution profile. - Departments. - Academic years. -
Sessions. - Programmes. - Semesters/terms. - Classes/sections. -
Subjects. - Faculty. - Students. - Enrolments. - Faculty allocations. -
Import/export.

Acceptance: - Create a programme and semester. - Add subjects. - Assign
faculty. - Enrol students. - Navigate through related records.

## Phase 3 --- OBE Framework

Build: - CO. - PO. - PSO. - Bloom levels. - Mapping matrix. -
Articulation matrix. - Versioning. - Approval workflows.

Acceptance: - Create and approve outcome records. - Map COs to
POs/PSOs. - Export a mapping matrix. - Preserve old approved versions.

## Phase 4 --- Academic Operations and Assessment

Build: - Attendance. - Study materials. - Lesson plans. - Assignments. -
Question bank. - Assessment setup. - Question-to-CO mapping. - Marks
entry. - Marks correction workflow.

Acceptance: - Faculty can assess assigned students. - Marks are
validated. - Corrections are audited. - Questions link to the correct CO
versions.

## Phase 5 --- Attainment Engine

Build: - Versioned attainment policy. - CO direct attainment. - PO
direct attainment. - PSO attainment. - Indirect attainment. - Final
attainment. - Calculation history. - Stale calculation detection. -
Justification. - Proposed planning. - Completion reports.

Acceptance: - Test cases pass against manually calculated examples. -
Reports show the exact policy and formula used. - Changes to source
marks trigger a recalculation requirement. - Published results are not
silently overwritten.

## Phase 6 --- Teacher and Student Portals

Build: - Teacher dashboard. - Student dashboard. - Subject views. -
Attendance views. - Material downloads. - Assignment submission. -
Released marks. - Feedback. - Notifications.

Acceptance: - Users only see their permitted records. - Students cannot
change official academic records. - Faculty cannot access unassigned
subjects.

## Phase 7 --- Reports and Documentation

Build: - All report templates. - PDF generation. - Excel/CSV exports. -
Course files. - Semester reports. - Programme reports. - Secure
downloads.

Acceptance: - PDF values match the database and calculation records. -
Logo and branding render correctly. - Page breaks and tables are
readable. - Unauthorized downloads are blocked.

## Phase 8 --- Hardening and deployment

Build/test: - Security review. - Permission review. - Database migration
review. - Backup and restore. - Responsive UI. - Accessibility. -
Performance. - Audit review. - Production deployment. - Monitoring and
error reporting.

Acceptance: - Deployment succeeds. - Critical workflows pass. -
Backup/restore procedure is tested. - No critical security issues
remain.

------------------------------------------------------------------------

# 31. Testing Strategy

## 31.1 Unit tests

Test: - CO achievement percentage. - Attainment level thresholds. -
Weighted assessment contribution. - CO-PO mapping calculation. - PO
programme aggregation. - Direct/indirect combination. - Rounding. -
Missing and absent data rules. - Marks validation.

## 31.2 Integration tests

Test: - Authentication and user profile linkage. - Role permission
checks. - Programme-semester-subject relations. - Faculty allocation. -
Student enrolment. - CO and PO versioning. - Mapping save/approval. -
Assessment marks. - Attainment persistence. - Storage permissions. - PDF
metadata.

## 31.3 End-to-end tests

Test complete journeys:

### Admin journey

Login → Create session → Create programme → Create semester → Add
subject → Assign faculty.

### OBE journey

Create CO → Create PO → Map CO-PO → Submit → Approve → Generate mapping
report.

### Faculty journey

Login → Open assigned subject → Create assessment → Map questions →
Enter marks → Calculate CO attainment → Submit report.

### Student journey

Login → View subject → View attendance → Download material → Submit
assignment → View released marks.

### Principal/HOD journey

Login → Review pending submission → Approve/reject → View report.

## 31.4 UI testing

Check: - Desktop. - Tablet. - Mobile. - Sidebar behavior. - Back
navigation. - Breadcrumbs. - Search and filters. - Table pagination. -
Dialogs. - Loading states. - Error states. - Keyboard navigation. -
Contrast and accessibility.

------------------------------------------------------------------------

# 32. Operational Logging and Monitoring

Use structured application logs.

Log: - Request/correlation ID. - User ID where available. -
Route/action. - Outcome. - Duration. - Error category. - Timestamp.

Do not log secrets, passwords, full session tokens or unnecessary
personal data.

Provide: - Server error logging. - Failed job tracking if background
jobs are introduced. - Audit log viewer for authorized administrators. -
Deployment/build logs. - Basic health check endpoint.

If background PDF or import jobs are added, track: - Job ID. - Requested
by. - Status. - Start/end time. - Failure reason. - Retry state.

------------------------------------------------------------------------

# 33. Performance and Reliability

-   Use pagination for large tables.
-   Add indexes for common filters.
-   Avoid fetching all students or marks at once.
-   Use server-side filtering and sorting.
-   Avoid N+1 database queries.
-   Use appropriate caching only for data that can safely be cached.
-   Revalidate pages after mutations.
-   Use database transactions for multi-step academic operations.
-   Avoid recalculating every programme attainment on every dashboard
    request.
-   Store calculation runs with their source versions.
-   Add safe retry handling for transient failures.
-   Keep large files in object storage rather than PostgreSQL rows.

------------------------------------------------------------------------

# 34. Accessibility and Usability

-   Use semantic HTML.
-   Label every form field.
-   Support keyboard navigation.
-   Provide visible focus indicators.
-   Use accessible dialog and menu components.
-   Do not rely only on colour for attainment status.
-   Use readable chart labels and legends.
-   Provide table headings and accessible names.
-   Ensure responsive layouts.
-   Keep common faculty tasks short and discoverable.

------------------------------------------------------------------------

# 35. Documentation Required

Maintain:

-   `README.md` --- setup and project overview.
-   `PLAN.md` --- this project plan.
-   `docs/architecture.md` --- architecture and request flow.
-   `docs/database.md` --- schema and relationships.
-   `docs/permissions.md` --- roles and permission matrix.
-   `docs/deployment.md` --- Supabase and Vercel deployment.
-   `docs/backup-restore.md` --- backup and recovery.
-   `docs/attainment-policy.md` --- formulas and policy configuration.
-   `docs/user-guide-admin.md`.
-   `docs/user-guide-faculty.md`.
-   `docs/user-guide-student.md`.

Update documentation when implementation changes.

------------------------------------------------------------------------

# 36. Claude Code Working Instructions

Claude Code must work incrementally and inspect the existing repository
before making changes.

## Required workflow

1.  Inspect repository and current files.
2.  Inspect MPI website and logo asset.
3.  Summarize the current project state.
4.  Identify missing information and assumptions.
5.  Create implementation checklist.
6.  Propose database schema.
7.  Validate schema relationships.
8.  Configure Supabase and Prisma.
9.  Implement authentication and permissions.
10. Implement reusable UI shell.
11. Build one complete vertical workflow at a time.
12. Test before moving to the next phase.
13. Keep `PLAN.md` and progress checklist updated.

## Do not

-   Build disconnected placeholder pages.
-   Hardcode dashboard statistics.
-   Invent official syllabus information.
-   Invent official CO/PO/PSO descriptions.
-   Invent approved attainment rules.
-   Expose secrets in client code.
-   Use frontend-only permission checks.
-   Allow silent modification of published marks.
-   Delete historical academic data casually.
-   Generate official reports from demo data.
-   Use `prisma db push` as production migration management.
-   Mark a feature complete when only its UI exists.

## Completion report after each phase

Report: - Files/modules created. - Database changes. - Functional
workflows. - Tests executed. - Tests passed/failed. -
Security/permission considerations. - Outstanding issues. - Next phase.

------------------------------------------------------------------------

# 37. Final Acceptance Checklist

## Branding and UI

-   [ ] Official MPI logo used correctly.
-   [ ] Brand colours sampled and approved.
-   [ ] Consistent design system.
-   [ ] Responsive desktop/tablet/mobile.
-   [ ] Compact, visual dashboard.
-   [ ] No dead buttons.
-   [ ] Back navigation and breadcrumbs.

## Authentication and permissions

-   [ ] Super Admin works.
-   [ ] Academic Admin works.
-   [ ] OBE Admin works.
-   [ ] Principal permissions work.
-   [ ] HOD permissions work.
-   [ ] Faculty permissions work.
-   [ ] Student permissions work.
-   [ ] Server-side authorization tested.

## Academic

-   [ ] Departments.
-   [ ] Academic years/sessions.
-   [ ] BBA.
-   [ ] BCA.
-   [ ] PGDM.
-   [ ] Semesters/terms.
-   [ ] Subjects.
-   [ ] Faculty allocation.
-   [ ] Student enrolment.

## OBE

-   [ ] CO management.
-   [ ] PO management.
-   [ ] PSO management.
-   [ ] Bloom's Taxonomy.
-   [ ] CO-PO mapping.
-   [ ] CO-PSO mapping.
-   [ ] Approval workflow.
-   [ ] Version history.
-   [ ] Attainment configuration.
-   [ ] CO attainment.
-   [ ] PO attainment.
-   [ ] PSO attainment.
-   [ ] Indirect attainment.
-   [ ] Justification.
-   [ ] Proposed planning.
-   [ ] Completion evidence.

## Academic operations

-   [ ] Attendance.
-   [ ] Study materials.
-   [ ] Assignments.
-   [ ] Question bank.
-   [ ] Question-to-CO mapping.
-   [ ] Marks entry.
-   [ ] Marks correction audit.

## Reporting

-   [ ] Course file.
-   [ ] CO report.
-   [ ] CO-PO matrix.
-   [ ] CO attainment PDF.
-   [ ] PO attainment PDF.
-   [ ] PSO attainment PDF.
-   [ ] Semester report.
-   [ ] Programme report.
-   [ ] Secure PDF download.
-   [ ] Excel/CSV export.

## Platform

-   [ ] Supabase connected.
-   [ ] Prisma migrations committed.
-   [ ] Secure environment variables.
-   [ ] Audit logs.
-   [ ] Loading/error/empty states.
-   [ ] Backup/restore tested.
-   [ ] Deployment verified.
-   [ ] Critical tests passed.

------------------------------------------------------------------------

# 38. Decisions and Information MPI Must Confirm

The following must be treated as open decisions, not silently assumed:

1.  Exact official logo file and approved brand colours.
2.  Exact legal/official institution name for documents.
3.  Whether PGDM is organized by semester, trimester or another term
    structure.
4.  Official BBA, BCA and PGDM syllabi.
5.  Subject codes, names, credits and contact hours.
6.  Approved CO, PO and PSO definitions.
7.  Approved CO-PO mapping process and approvers.
8.  Direct and indirect attainment weightages.
9.  CO target marks and attainment thresholds.
10. Treatment of absent, exempted and unassessed students.
11. Programme-level PO aggregation method.
12. Academic year/session naming and calendar.
13. Who can publish marks and approve corrections.
14. Whether students should see CO-wise attainment or only released
    academic results.
15. Whether the ERP should later integrate with existing MPI login
    portals.
16. Initial admin email addresses and account activation process.
17. Whether the first pilot is for one department/programme or the whole
    institution.
18. Data backup and retention requirements.

------------------------------------------------------------------------

# 39. Recommended First Build

Do not ask Claude Code to implement every module in one uncontrolled
pass.

First complete this end-to-end slice:

1.  MPI-branded login.
2.  Three role-specific admin accounts.
3.  Dashboard and sidebar.
4.  Academic session creation.
5.  Programme creation.
6.  Semester creation.
7.  Subject creation.
8.  Faculty allocation.
9.  CO creation.
10. PO creation.
11. CO-PO mapping.
12. One assessment.
13. Marks entry.
14. CO attainment calculation.
15. One branded PDF report.
16. Audit log and approval flow.

This proves the database, permissions, navigation, calculation engine
and PDF architecture before expanding the application.

**Final product principle:** Build a secure, visually excellent,
interconnected academic ERP that MPI can grow over multiple academic
years. Correct academic data, traceable calculations, reliable history
and ease of use must take priority over the number of screens delivered.
