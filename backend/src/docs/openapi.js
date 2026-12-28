const idParam = (name, description) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'integer' },
  description
});

const jsonBody = (properties, required = [], example = undefined) => ({
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        ...(required.length ? { required } : {}),
        properties
      },
      ...(example ? { example } : {})
    }
  }
});

const auth = [{ bearerAuth: [] }];

const stdResponses = (okDesc = 'Success') => ({
  200: { description: okDesc },
  400: { description: 'Validation or business-rule error' },
  401: { description: 'Unauthorized — missing or invalid JWT' },
  403: { description: 'Forbidden — insufficient role permissions' }
});

const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Smart Recruitment & Applicant Tracking System (ATS) API',
    version: '1.0.0',
    description:
      'Interactive OpenAPI 3.0 documentation for the Smart ATS Express + MySQL backend. ' +
      'Call **POST /auth/login** (demo: `admin@qveto.io` / `hr@qveto.io` / `alex.rivera@example.com` with `Password123!`), ' +
      'copy the returned JWT token, and click **Authorize** above to test protected endpoints.'
  },
  servers: [
    { url: 'http://localhost:5000/api/v1', description: 'Local Development Server' },
    { url: '/api/v1', description: 'Current Host' }
  ],
  tags: [
    { name: 'Health', description: 'Service liveness check' },
    { name: 'Auth', description: 'Registration, Email PIN verification, Login & Password Reset' },
    { name: 'Admin', description: 'User directory, role/status management & audit logs (ADMIN)' },
    { name: 'Jobs', description: 'Public job catalog & HR requisition lifecycle' },
    { name: 'Candidates', description: 'Candidate profile & private resume upload/preview/download/delete' },
    { name: 'Applications', description: 'Applications, Kanban stage transitions, withdrawals & history' },
    { name: 'Interviews', description: 'Interview scheduling, rescheduling & scorecards' },
    { name: 'Offers & Onboarding', description: 'Offer generation, candidate response & onboarding checklist' },
    { name: 'Analytics', description: 'Hiring funnel KPIs, conversion rates & delivery SLA' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste JWT from POST /api/v1/auth/login (without the "Bearer " prefix).'
      }
    }
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        responses: { 200: { description: 'Backend service is UP' } }
      }
    },

    // ==================== AUTH ====================
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Candidate self-registration',
        requestBody: jsonBody(
          {
            fullName: { type: 'string', maxLength: 150 },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            confirmPassword: { type: 'string' },
            verificationCode: { type: 'string', description: '6-digit email verification PIN' },
            phone: { type: 'string' },
            experienceYears: { type: 'number' },
            skills: { type: 'array', items: { type: 'string' } },
            linkedinUrl: { type: 'string', format: 'uri' }
          },
          ['fullName', 'email', 'password'],
          {
            fullName: 'Jane Doe',
            email: 'jane.doe@example.com',
            password: 'Password123!',
            confirmPassword: 'Password123!',
            verificationCode: '123456',
            experienceYears: 3,
            skills: ['React', 'Node.js']
          }
        ),
        responses: {
          201: { description: 'Candidate registered' },
          400: { description: 'Validation error or invalid PIN' }
        }
      }
    },
    '/auth/send-verification-otp': {
      post: {
        tags: ['Auth'],
        summary: 'Send 6-digit email verification PIN',
        requestBody: jsonBody(
          { email: { type: 'string', format: 'email' } },
          ['email'],
          { email: 'jane.doe@example.com' }
        ),
        responses: { 200: { description: 'Verification PIN dispatched' } }
      }
    },
    '/auth/verify-pin': {
      post: {
        tags: ['Auth'],
        summary: 'Verify 6-digit email verification PIN',
        requestBody: jsonBody(
          {
            email: { type: 'string', format: 'email' },
            pin: { type: 'string', minLength: 6, maxLength: 6 }
          },
          ['email', 'pin'],
          { email: 'jane.doe@example.com', pin: '123456' }
        ),
        responses: { 200: { description: 'PIN verified' }, 400: { description: 'Invalid or expired PIN' } }
      }
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request password reset OTP code',
        requestBody: jsonBody(
          { email: { type: 'string', format: 'email' } },
          ['email'],
          { email: 'alex.rivera@example.com' }
        ),
        responses: { 200: { description: 'Reset OTP dispatched' } }
      }
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Verify OTP and set new password',
        requestBody: jsonBody(
          {
            email: { type: 'string', format: 'email' },
            otpCode: { type: 'string', minLength: 6, maxLength: 6 },
            newPassword: { type: 'string', minLength: 8 },
            confirmPassword: { type: 'string' }
          },
          ['email', 'otpCode', 'newPassword', 'confirmPassword'],
          {
            email: 'alex.rivera@example.com',
            otpCode: '123456',
            newPassword: 'NewPassword123!',
            confirmPassword: 'NewPassword123!'
          }
        ),
        responses: { 200: { description: 'Password reset successfully' }, 400: { description: 'Invalid OTP or mismatch' } }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user & return JWT',
        requestBody: jsonBody(
          {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' }
          },
          ['email', 'password'],
          { email: 'hr@qveto.io', password: 'Password123!' }
        ),
        responses: { 200: { description: 'Returns JWT token & user profile' }, 401: { description: 'Invalid credentials' } }
      }
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently logged-in user',
        security: auth,
        responses: stdResponses('Current user context')
      }
    },

    // ==================== ADMIN ====================
    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'Paginated list of users (ADMIN)',
        security: auth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['ADMIN', 'HR', 'CANDIDATE'] } }
        ],
        responses: stdResponses('Paginated user list')
      },
      post: {
        tags: ['Admin'],
        summary: 'Provision internal HR or Admin account (ADMIN)',
        security: auth,
        requestBody: jsonBody(
          {
            fullName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            role: { type: 'string', enum: ['ADMIN', 'HR'] }
          },
          ['fullName', 'email', 'password', 'role'],
          { fullName: 'Rachel Green', email: 'rachel.hr@qveto.io', password: 'Password123!', role: 'HR' }
        ),
        responses: { 201: { description: 'Account created' }, 400: { description: 'Validation error' }, 403: { description: 'ADMIN only' } }
      }
    },
    '/admin/users/{id}/role': {
      patch: {
        tags: ['Admin'],
        summary: 'Change user authorization role (ADMIN)',
        security: auth,
        parameters: [idParam('id', 'User ID')],
        requestBody: jsonBody(
          { role: { type: 'string', enum: ['ADMIN', 'HR', 'CANDIDATE'] } },
          ['role'],
          { role: 'HR' }
        ),
        responses: stdResponses('Role updated')
      }
    },
    '/admin/users/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Activate or deactivate user account (ADMIN)',
        security: auth,
        parameters: [idParam('id', 'User ID')],
        requestBody: jsonBody(
          { isActive: { type: 'boolean' } },
          ['isActive'],
          { isActive: true }
        ),
        responses: stdResponses('Status updated')
      }
    },
    '/admin/audit-logs': {
      get: {
        tags: ['Admin'],
        summary: 'System audit logs (ADMIN)',
        security: auth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'applicationId', in: 'query', schema: { type: 'integer' } }
        ],
        responses: stdResponses('Paginated audit logs')
      }
    },

    // ==================== JOBS ====================
    '/jobs': {
      get: {
        tags: ['Jobs'],
        summary: 'List published jobs (public) or all jobs (HR/ADMIN)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] } }
        ],
        responses: { 200: { description: 'Paginated job list' } }
      },
      post: {
        tags: ['Jobs'],
        summary: 'Create a new job posting (HR, ADMIN)',
        security: auth,
        requestBody: jsonBody(
          {
            title: { type: 'string' },
            department: { type: 'string' },
            location: { type: 'string' },
            employmentType: { type: 'string', enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'] },
            description: { type: 'string' },
            requirements: { type: 'string' },
            status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] }
          },
          ['title', 'department', 'location', 'description', 'requirements'],
          {
            title: 'Backend Engineer',
            department: 'Engineering',
            location: 'Remote',
            employmentType: 'FULL_TIME',
            description: 'Build scalable Express & MySQL APIs.',
            requirements: '3+ years Node.js, SQL.',
            status: 'DRAFT'
          }
        ),
        responses: { 201: { description: 'Job created' }, 401: { description: 'Unauthorized' }, 403: { description: 'HR/ADMIN only' } }
      }
    },
    '/jobs/{id}': {
      get: {
        tags: ['Jobs'],
        summary: 'Get single job details',
        parameters: [idParam('id', 'Job ID')],
        responses: { 200: { description: 'Job details' }, 404: { description: 'Job not found' } }
      },
      put: {
        tags: ['Jobs'],
        summary: 'Update job details (HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Job ID')],
        requestBody: jsonBody(
          {
            title: { type: 'string' },
            department: { type: 'string' },
            location: { type: 'string' },
            employmentType: { type: 'string', enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'] },
            description: { type: 'string' },
            requirements: { type: 'string' },
            status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] }
          },
          ['title', 'department', 'location', 'description', 'requirements']
        ),
        responses: stdResponses('Job updated')
      }
    },
    '/jobs/{id}/status': {
      patch: {
        tags: ['Jobs'],
        summary: 'Publish, close, or archive a job (HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Job ID')],
        requestBody: jsonBody(
          { status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED'] } },
          ['status'],
          { status: 'PUBLISHED' }
        ),
        responses: stdResponses('Job status updated')
      }
    },

    // ==================== CANDIDATES ====================
    '/candidates/profile': {
      get: {
        tags: ['Candidates'],
        summary: 'Get candidate profile (own, or target via ?candidateId= for HR/ADMIN)',
        security: auth,
        parameters: [{ name: 'candidateId', in: 'query', schema: { type: 'integer' } }],
        responses: stdResponses('Candidate profile and resume list')
      },
      put: {
        tags: ['Candidates'],
        summary: 'Update own candidate profile (CANDIDATE)',
        security: auth,
        requestBody: jsonBody(
          {
            phone: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } },
            experienceYears: { type: 'number' },
            linkedinUrl: { type: 'string', format: 'uri' }
          },
          [],
          { phone: '+1-555-0199', skills: ['React', 'Node.js', 'MySQL'], experienceYears: 4, linkedinUrl: 'https://linkedin.com/in/demo' }
        ),
        responses: stdResponses('Profile updated')
      }
    },
    '/candidates/resume': {
      post: {
        tags: ['Candidates'],
        summary: 'Upload private resume PDF/DOC/DOCX max 5MB (CANDIDATE)',
        security: auth,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['resume'],
                properties: {
                  resume: { type: 'string', format: 'binary' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Resume uploaded' }, 400: { description: 'Invalid file type or size' } }
      }
    },
    '/candidates/resume/{id}/download': {
      get: {
        tags: ['Candidates'],
        summary: 'Secure private download of resume (owner, HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Resume ID')],
        responses: { 200: { description: 'Binary file download' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' } }
      }
    },
    '/candidates/resume/{id}/preview': {
      get: {
        tags: ['Candidates'],
        summary: 'Inline browser preview of resume (owner, HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Resume ID')],
        responses: { 200: { description: 'Inline PDF/document stream' }, 403: { description: 'Forbidden' }, 404: { description: 'Not found' } }
      }
    },
    '/candidates/resume/{id}': {
      delete: {
        tags: ['Candidates'],
        summary: 'Delete owned resume and stored file (CANDIDATE)',
        security: auth,
        parameters: [idParam('id', 'Resume ID')],
        responses: stdResponses('Resume deleted')
      }
    },

    // ==================== APPLICATIONS ====================
    '/applications': {
      post: {
        tags: ['Applications'],
        summary: 'Apply to a published job (CANDIDATE)',
        security: auth,
        requestBody: jsonBody(
          {
            jobId: { type: 'integer' },
            resumeId: { type: 'integer' }
          },
          ['jobId'],
          { jobId: 1, resumeId: 1 }
        ),
        responses: { 201: { description: 'Application submitted' }, 400: { description: 'Duplicate or invalid job' } }
      },
      get: {
        tags: ['Applications'],
        summary: 'List pipeline applications with filters (HR, ADMIN)',
        security: auth,
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'jobId', in: 'query', schema: { type: 'integer' } },
          { name: 'stage', in: 'query', schema: { type: 'string', enum: ['APPLIED', 'SCREENING', 'INTERVIEW', 'SELECTED', 'OFFERED', 'REJECTED'] } }
        ],
        responses: stdResponses('Paginated applications')
      }
    },
    '/applications/my': {
      get: {
        tags: ['Applications'],
        summary: 'View own applications and progress timeline (CANDIDATE)',
        security: auth,
        responses: stdResponses('Candidate applications')
      }
    },
    '/applications/{id}': {
      get: {
        tags: ['Applications'],
        summary: 'View single application with activity timeline (HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Application ID')],
        responses: stdResponses('Application details & audit trail')
      }
    },
    '/applications/{id}/stage': {
      patch: {
        tags: ['Applications'],
        summary: 'Transition Kanban stage with audit log (HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Application ID')],
        requestBody: jsonBody(
          {
            toStage: { type: 'string', enum: ['APPLIED', 'SCREENING', 'INTERVIEW', 'SELECTED', 'OFFERED', 'REJECTED'] },
            notes: { type: 'string' }
          },
          ['toStage'],
          { toStage: 'SCREENING', notes: 'Strong backend fundamentals.' }
        ),
        responses: stdResponses('Stage transitioned')
      }
    },
    '/applications/{id}/withdraw': {
      patch: {
        tags: ['Applications'],
        summary: 'Withdraw own unreviewed application within 24h (CANDIDATE)',
        security: auth,
        parameters: [idParam('id', 'Application ID')],
        requestBody: jsonBody(
          { reason: { type: 'string', maxLength: 500 } },
          [],
          { reason: 'Accepted another opportunity.' }
        ),
        responses: stdResponses('Application withdrawn')
      }
    },
    '/applications/{id}/dismiss': {
      patch: {
        tags: ['Applications'],
        summary: 'Hide an already withdrawn application from own list (CANDIDATE)',
        security: auth,
        parameters: [idParam('id', 'Application ID')],
        responses: stdResponses('Withdrawn application hidden')
      }
    },

    // ==================== INTERVIEWS ====================
    '/interviews': {
      post: {
        tags: ['Interviews'],
        summary: 'Schedule an interview (HR, ADMIN)',
        security: auth,
        requestBody: jsonBody(
          {
            applicationId: { type: 'integer' },
            scheduledAt: { type: 'string', format: 'date-time' },
            durationMinutes: { type: 'integer', minimum: 15, maximum: 240 },
            meetingLink: { type: 'string', format: 'uri' }
          },
          ['applicationId', 'scheduledAt', 'meetingLink'],
          {
            applicationId: 1,
            scheduledAt: '2026-12-28T10:00:00.000Z',
            durationMinutes: 60,
            meetingLink: 'https://meet.qveto.io/panel-101'
          }
        ),
        responses: { 201: { description: 'Interview scheduled' }, 400: { description: 'Validation error' } }
      },
      get: {
        tags: ['Interviews'],
        summary: 'Role-scoped list of interviews',
        security: auth,
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['SCHEDULED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED'] } },
          { name: 'applicationId', in: 'query', schema: { type: 'integer' } }
        ],
        responses: stdResponses('Interviews list')
      }
    },
    '/interviews/{id}': {
      patch: {
        tags: ['Interviews'],
        summary: 'Update interview status, rating or feedback (HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Interview ID')],
        requestBody: jsonBody(
          {
            status: { type: 'string', enum: ['SCHEDULED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED'] },
            feedbackNotes: { type: 'string' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            scheduledAt: { type: 'string', format: 'date-time' },
            meetingLink: { type: 'string', format: 'uri' }
          },
          [],
          { status: 'COMPLETED', rating: 5, feedbackNotes: 'Excellent system design round.' }
        ),
        responses: stdResponses('Interview updated')
      }
    },

    // ==================== OFFERS & ONBOARDING ====================
    '/offers': {
      post: {
        tags: ['Offers & Onboarding'],
        summary: 'Generate formal offer for a SELECTED candidate (HR, ADMIN)',
        security: auth,
        requestBody: jsonBody(
          {
            applicationId: { type: 'integer' },
            salaryOffered: { type: 'number', minimum: 1000 },
            joiningDate: { type: 'string', format: 'date' },
            offerLetterContent: { type: 'string' },
            status: { type: 'string', enum: ['DRAFT', 'ISSUED'] }
          },
          ['applicationId', 'salaryOffered', 'joiningDate', 'offerLetterContent'],
          {
            applicationId: 1,
            salaryOffered: 120000,
            joiningDate: '2027-01-15',
            offerLetterContent: 'We are pleased to offer you the Senior Engineer role.',
            status: 'ISSUED'
          }
        ),
        responses: { 201: { description: 'Offer generated' }, 400: { description: 'Validation error' } }
      }
    },
    '/offers/{id}/respond': {
      patch: {
        tags: ['Offers & Onboarding'],
        summary: 'Accept or decline an offer (CANDIDATE)',
        security: auth,
        parameters: [idParam('id', 'Offer ID')],
        requestBody: jsonBody(
          { decision: { type: 'string', enum: ['ACCEPTED', 'DECLINED'] } },
          ['decision'],
          { decision: 'ACCEPTED' }
        ),
        responses: stdResponses('Offer response recorded')
      }
    },
    '/offers/{id}/onboarding': {
      get: {
        tags: ['Offers & Onboarding'],
        summary: 'Get offer details & onboarding checklist (owner, HR, ADMIN)',
        security: auth,
        parameters: [idParam('id', 'Offer ID')],
        responses: stdResponses('Offer and onboarding tasks')
      }
    },
    '/offers/onboarding/{taskId}': {
      patch: {
        tags: ['Offers & Onboarding'],
        summary: 'Update onboarding task completion status',
        security: auth,
        parameters: [idParam('taskId', 'Onboarding Task ID')],
        requestBody: jsonBody(
          { isCompleted: { type: 'boolean' } },
          ['isCompleted'],
          { isCompleted: true }
        ),
        responses: stdResponses('Onboarding task updated')
      }
    },

    // ==================== ANALYTICS ====================
    '/analytics/summary': {
      get: {
        tags: ['Analytics'],
        summary: 'Hiring pipeline KPIs, conversion rates & SLA (HR, ADMIN)',
        security: auth,
        parameters: [
          { name: 'jobId', in: 'query', schema: { type: 'integer' } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } }
        ],
        responses: stdResponses('Analytics summary')
      }
    }
  }
};

module.exports = openapiSpec;
