// =============================================
// Memory Layer — Context Builder
// =============================================

import { MemoryStore, FactMemory, DynamicMemory, Commitment, MemoryTopic } from './types';
import { generateId } from './storage';

export function createEmptyMemory(): MemoryStore {
  return { facts: [], dynamic: [], temporal: [], commitments: [] };
}

export function addFact(
  memory: MemoryStore,
  key: string,
  value: string,
  topic: MemoryTopic = 'general',
): MemoryStore {
  const existing = memory.facts.findIndex(f => f.key === key && f.topic === topic);
  const now = Date.now();
  if (existing >= 0) {
    const facts = [...memory.facts];
    facts[existing] = { ...facts[existing], value, updatedAt: now };
    return { ...memory, facts };
  }
  const newFact: FactMemory = { key, value, topic, createdAt: now, updatedAt: now };
  return { ...memory, facts: [...memory.facts, newFact] };
}

export function updateDynamic(
  memory: MemoryStore,
  key: string,
  value: string,
  topic: MemoryTopic = 'general',
): MemoryStore {
  const existing = memory.dynamic.findIndex(d => d.key === key);
  const now = Date.now();
  if (existing >= 0) {
    const dynamic = [...memory.dynamic];
    dynamic[existing] = { key, value, topic, updatedAt: now };
    return { ...memory, dynamic };
  }
  const newDynamic: DynamicMemory = { key, value, topic, updatedAt: now };
  return { ...memory, dynamic: [...memory.dynamic, newDynamic] };
}

export function addCommitment(
  memory: MemoryStore,
  description: string,
  deadline?: number,
): MemoryStore {
  const commitment: Commitment = {
    id: generateId(), description, commitDate: Date.now(), deadline,
    topic: 'general', status: 'pending',
  };
  return { ...memory, commitments: [...memory.commitments, commitment] };
}

export function updateCommitmentStatus(
  memory: MemoryStore,
  id: string,
  status: Commitment['status'],
  reason?: string,
): MemoryStore {
  const commitments = memory.commitments.map(c => c.id !== id ? c : {
    ...c,
    status,
    completionDate: status === 'completed' ? Date.now() : c.completionDate,
    missReason: status === 'missed' ? reason : c.missReason,
  });
  return { ...memory, commitments };
}

// Kept for compatibility with existing frontend imports. Persistent extraction
// now runs on the backend so browser state cannot overwrite server memory.
export const MEMORY_EXTRACTION_PROMPT = `Analyze the conversation and extract only meaningful facts, current state, and specific commitments. Return JSON only.`;
