import { createStore } from '../store'
import type { ErrId } from '../data/errors'
import type { Topic } from './game'

/** The log of played quizzes for the cabinet: only numbers, no nicknames. */
export interface Log { id: string; day: string; topic: Topic; n: number; round: number; demo: boolean; qs: { k: 'q' | 's'; id: string; v: number; n: number; ok: number; top: ErrId | null; topN: number }[]; errs: [ErrId, number][]; seen: ErrId[] }
export const logs = createStore<{ list: Log[] }>({ list: [] }, 'fl.kviz')
