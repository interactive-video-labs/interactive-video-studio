import type {
  IVLabsCuePoint,
  IVLabsInteractionType,
  IVLabsProjectBundle,
  IVLabsSegment,
} from '../schema/ivlabsSchema';

export interface BackendClientConfig {
  /** Base URL for FastAPI or Flask backend (e.g. "http://localhost:8000") */
  baseUrl: string;
  /** Optional bearer token forwarded as Authorization header */
  authToken?: string;
  /** Additional request headers */
  headers?: Record<string, string>;
  /** Request timeout in milliseconds (default: 10000) */
  timeoutMs?: number;
  /** Optional route overrides so the client adapts to FastAPI or Flask paths */
  routes?: {
    getProject?: (projectId: string) => string;
    saveProject?: (projectId: string) => string;
    validateTransition?: string;
    recordDecision?: string;
    getSessionState?: (sessionId: string) => string;
  };
}

export interface TransitionValidationRequest {
  projectId?: string;
  fromSegmentId: string;
  toSegmentId: string;
  cueId?: string;
  optionId?: string;
}

export interface TransitionValidationResponse {
  valid: boolean;
  reason?: string;
  normalizedTargetSegmentId?: string;
}

export interface DecisionRecordRequest {
  sessionId: string;
  projectId?: string;
  segmentId: string;
  cueId: string;
  interactionType: IVLabsInteractionType;
  response: string | string[] | Record<string, unknown>;
  targetSegmentId?: string;
  timestampSec?: number;
}

export interface SessionStateResponse {
  sessionId: string;
  currentSegmentId?: string;
  decisions: Array<{
    cueId: string;
    segmentId: string;
    targetSegmentId?: string;
    recordedAt?: string;
  }>;
}

export interface BackendBundlePayload extends IVLabsProjectBundle {
  id?: string;
  title?: string;
  segments: IVLabsSegment[];
  cues: IVLabsCuePoint[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isBackendBundlePayload(value: unknown): value is BackendBundlePayload {
  if (!isRecord(value) || !Array.isArray(value.segments) || !Array.isArray(value.cues)) {
    return false;
  }

  return value.segments.every(
    (segment) => isRecord(segment) && typeof segment.id === 'string'
  ) && value.cues.every(
    (cue) => isRecord(cue) && typeof cue.id === 'string'
  );
}

export class BackendApiError extends Error {
  readonly status: number;
  readonly url: string;
  readonly details?: unknown;

  constructor(message: string, status: number, url: string, details?: unknown) {
    super(message);
    this.name = 'BackendApiError';
    this.status = status;
    this.url = url;
    this.details = details;
  }
}

const DEFAULT_ROUTES = {
  getProject: (projectId: string) => `/api/v1/projects/${encodeURIComponent(projectId)}`,
  saveProject: (projectId: string) => `/api/v1/projects/${encodeURIComponent(projectId)}`,
  validateTransition: '/api/v1/transitions/validate',
  recordDecision: '/api/v1/decisions',
  getSessionState: (sessionId: string) =>
    `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
};

export class IVLabsBackendClient {
  private readonly baseUrl: string;
  private readonly authToken?: string;
  private readonly extraHeaders: Record<string, string>;
  private readonly timeoutMs: number;
  private readonly routes: Required<NonNullable<BackendClientConfig['routes']>>;

  constructor(config: BackendClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.authToken = config.authToken;
    this.extraHeaders = config.headers ?? {};
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.routes = {
      ...DEFAULT_ROUTES,
      ...config.routes,
    };
  }

  private async request<T>(
    path: string,
    init: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...this.extraHeaders,
    };

    if (init.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`;
    }

    try {
      const response = await fetch(url, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const payload = contentType.includes('application/json')
        ? await response.json().catch(() => undefined)
        : await response.text().catch(() => undefined);

      if (!response.ok) {
        throw new BackendApiError(
          `Backend request failed (${response.status}) for ${path}`,
          response.status,
          url,
          payload
        );
      }

      return payload as T;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Fetch a project bundle (segments, cues, translations) from the backend */
  async fetchProjectBundle(projectId: string): Promise<BackendBundlePayload> {
    const payload = await this.request<unknown>(this.routes.getProject(projectId), {
      method: 'GET',
    });
    if (!isBackendBundlePayload(payload)) {
      throw new Error(
        `Invalid backend response for project "${projectId}": expected a project object with "segments" and "cues" arrays whose items have string IDs.`
      );
    }
    return payload;
  }

  /** Persist an authored bundle (stripped of editor-only canvas state) */
  async saveProjectBundle(
    projectId: string,
    bundle: IVLabsProjectBundle
  ): Promise<BackendBundlePayload> {
    return this.request<BackendBundlePayload>(this.routes.saveProject(projectId), {
      method: 'PUT',
      body: JSON.stringify(bundle),
    });
  }

  /** Validate a branching edge against server-side transition rules */
  async validateNodeTransition(
    req: TransitionValidationRequest
  ): Promise<TransitionValidationResponse> {
    return this.request<TransitionValidationResponse>(this.routes.validateTransition, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  /** Record a viewer or preview interaction decision */
  async recordDecision(req: DecisionRecordRequest): Promise<void> {
    await this.request<unknown>(this.routes.recordDecision, {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  /** Restore session state / decision history */
  async fetchSessionState(sessionId: string): Promise<SessionStateResponse> {
    return this.request<SessionStateResponse>(this.routes.getSessionState(sessionId), {
      method: 'GET',
    });
  }
}

export function createBackendClient(config: BackendClientConfig): IVLabsBackendClient {
  return new IVLabsBackendClient(config);
}