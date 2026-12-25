import type { paths } from '@/shared/api/schema';

type AgentResponse = paths['/api/agent']['post']['responses'][200]['content'];
export type Turn = AgentResponse['application/json'];
export type AgentEvent = AgentResponse['text/x-ndjson'];
