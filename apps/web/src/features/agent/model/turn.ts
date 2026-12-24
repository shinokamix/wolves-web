import type { paths } from '@/shared/api/schema';

export type Turn = paths['/api/agent']['post']['responses'][200]['content']['application/json'];
