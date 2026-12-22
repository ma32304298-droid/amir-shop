import { useCallback, useRef, useState } from 'react';
import type { ProofAuditFieldsValue, ProofOcrState } from '@/components/payment-proof-fields';
import { extractProofData, type ProofOcrResult } from '@/lib/proof-ocr';

const IDLE: ProofOcrState = {
  status: 'idle', progress: 0, confidence: null,
  autoFilled: { reference: false, amount: false, date: false, bank: false },
};

/**
 * Runs client-side OCR when a proof image is chosen and auto-fills the
 * verification fields. Customer corrections always win afterwards.
 */
export function useProofOcr(
  setFields: (updater: (prev: ProofAuditFieldsValue) => ProofAuditFieldsValue) => void,
) {
  const [ocr, setOcr] = useState<ProofOcrState>(IDLE);
  const [result, setResult] = useState<ProofOcrResult | null>(null);
  const runId = useRef(0);

  const runOcr = useCallback((file: File) => {
    const id = ++runId.current;
    setResult(null);
    setOcr({ ...IDLE, status: 'running' });
    void extractProofData(file, percent => {
      if (runId.current === id) setOcr(prev => ({ ...prev, progress: percent }));
    }).then(extracted => {
      if (runId.current !== id) return;
      setResult(extracted);
      setFields(prev => ({
        reference: extracted.reference ?? prev.reference,
        declaredAmount: extracted.amount !== null ? String(extracted.amount) : prev.declaredAmount,
        transferDate: extracted.date ?? prev.transferDate,
      }));
      setOcr({
        status: 'done',
        progress: 100,
        confidence: extracted.confidence,
        autoFilled: {
          reference: Boolean(extracted.reference),
          amount: extracted.amount !== null,
          date: Boolean(extracted.date),
          bank: extracted.bank !== 'unknown',
        },
      });
    }).catch(() => {
      if (runId.current === id) setOcr({ ...IDLE, status: 'failed' });
    });
  }, [setFields]);

  const resetOcr = useCallback(() => {
    runId.current += 1;
    setResult(null);
    setOcr(IDLE);
  }, []);

  return { ocr, ocrResult: result, runOcr, resetOcr };
}
