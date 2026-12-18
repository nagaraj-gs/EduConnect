import { mockMindMaps, mockNotes, mockNoteSummaries, mockStudyGroups, mockStudySessions, mockTutorSessions } from '../data/mockData';
import type { MindMap, Note, NoteSummary, StudyGroup, StudySession, TutorSession } from '../types';

const NOTES_KEY = 'educonnect-notes';
const SUMMARIES_KEY = 'educonnect-note-summaries';
const GROUPS_KEY = 'educonnect-study-groups';
const SESSIONS_KEY = 'educonnect-study-sessions';
const MIND_MAPS_KEY = 'educonnect-mind-maps';
const TUTOR_SESSIONS_KEY = 'educonnect-tutor-sessions';

function readStoredArray<T>(key: string, initialValue: T[]): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return initialValue;
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error('Stored value is not a list');
    return parsed as T[];
  } catch (error) {
    console.error(`Unable to load ${key} from local storage:`, error);
    return initialValue;
  }
}

export function getStudyNotes(): Note[] {
  return readStoredArray<Note>(NOTES_KEY, mockNotes).map(note => ({
    ...note,
    createdAt: new Date(note.createdAt),
    updatedAt: new Date(note.updatedAt),
  }));
}

export function saveStudyNotes(notes: Note[]): void {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

export function getNoteSummaries(): NoteSummary[] {
  return readStoredArray<NoteSummary>(SUMMARIES_KEY, mockNoteSummaries).map(summary => ({
    ...summary,
    createdAt: new Date(summary.createdAt),
  }));
}

export function saveNoteSummaries(summaries: NoteSummary[]): void {
  localStorage.setItem(SUMMARIES_KEY, JSON.stringify(summaries));
}

export function getStudyGroups(): StudyGroup[] {
  return readStoredArray<StudyGroup>(GROUPS_KEY, mockStudyGroups).map(group => ({
    ...group,
    createdAt: new Date(group.createdAt),
  }));
}

export function saveStudyGroups(groups: StudyGroup[]): void {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
}

export function getStudySessions(): StudySession[] {
  return readStoredArray<StudySession>(SESSIONS_KEY, mockStudySessions).map(session => ({
    ...session,
    date: new Date(session.date),
  }));
}

export function saveStudySessions(sessions: StudySession[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getMindMaps(): MindMap[] {
  return readStoredArray<MindMap>(MIND_MAPS_KEY, mockMindMaps).map(map => ({
    ...map,
    createdAt: new Date(map.createdAt),
    updatedAt: new Date(map.updatedAt),
  }));
}

export function saveMindMaps(maps: MindMap[]): void {
  localStorage.setItem(MIND_MAPS_KEY, JSON.stringify(maps));
}

export function getTutorSessions(): TutorSession[] {
  return readStoredArray<TutorSession>(TUTOR_SESSIONS_KEY, mockTutorSessions).map(session => ({
    ...session,
    date: new Date(session.date),
  }));
}

export function saveTutorSessions(sessions: TutorSession[]): void {
  localStorage.setItem(TUTOR_SESSIONS_KEY, JSON.stringify(sessions));
}
