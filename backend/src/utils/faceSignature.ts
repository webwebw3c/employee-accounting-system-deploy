function toVector(signature: string): number[] {
  return signature
    .split(',')
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value));
}

export function compareFaceSignatures(reference: string | null | undefined, candidate: string | null | undefined) {
  if (!reference || !candidate) {
    return { score: 0, passed: false, reason: 'SIGNATURE_MISSING' };
  }

  const refVector = toVector(reference);
  const candidateVector = toVector(candidate);

  if (refVector.length === 0 || candidateVector.length === 0 || refVector.length !== candidateVector.length) {
    return { score: 0, passed: false, reason: 'SIGNATURE_INVALID' };
  }

  const distance = Math.sqrt(
    refVector.reduce((sum, value, index) => sum + Math.pow(value - candidateVector[index], 2), 0)
  );

  const maxDistance = Math.sqrt(refVector.length);
  const normalized = Math.max(0, 1 - distance / maxDistance);

  return {
    score: Number(normalized.toFixed(4)),
    passed: normalized >= 0.82,
    reason: normalized >= 0.82 ? 'MATCH' : 'MISMATCH'
  };
}
