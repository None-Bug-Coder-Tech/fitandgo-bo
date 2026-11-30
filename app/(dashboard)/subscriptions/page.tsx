"use client";

import { useCallback, useEffect, useState } from "react";
import {
  QueryEmpty,
  QueryError,
  QueryLoading,
} from "@/components/QueryState";
import {
  approveSubscription,
  getErrorMessage,
  getPendingSubscriptionPayments,
  getSubscriptionReceipt,
  rejectSubscription,
} from "@/lib/api";
import type { PendingSubscriptionPayment } from "@/lib/types";

export default function SubscriptionsPage() {
  const [items, setItems] = useState<PendingSubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await getPendingSubscriptionPayments());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function viewReceipt(receiptId: string) {
    setFormError(null);
    try {
      const res = await getSubscriptionReceipt(receiptId);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  }

  async function onApprove(item: PendingSubscriptionPayment) {
    setBusyId(item.id);
    setFormError(null);
    setSuccess(null);
    try {
      await approveSubscription(item.id, {
        note: notes[item.id]?.trim() || "Verified",
      });
      setSuccess(`Approved ${item.organisationName}.`);
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function onReject(item: PendingSubscriptionPayment) {
    const note = notes[item.id]?.trim();
    if (!note) {
      setFormError("Add a rejection note before rejecting.");
      return;
    }
    setBusyId(item.id);
    setFormError(null);
    setSuccess(null);
    try {
      await rejectSubscription(item.id, { note });
      setSuccess(`Rejected ${item.organisationName}.`);
      await load();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <QueryLoading message="Loading pending payments…" />;
  if (error) return <QueryError error={error} onRetry={load} />;

  return (
    <div className="org-page">
      <div className="page-header">
        <div>
          <h1 className="font-brand">Subscription review</h1>
          <p className="page-subtitle">
            Review pending gym payment requests and approve or reject them.
          </p>
        </div>
      </div>

      {formError ? <div className="alert alert-error">{formError}</div> : null}
      {success ? <div className="alert alert-success">{success}</div> : null}

      {!items.length ? (
        <QueryEmpty
          title="No pending requests"
          hint="New subscription payment requests will appear here."
        />
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Organisation</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Method / ref</th>
                <th>Submitted</th>
                <th>Note</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const busy = busyId === item.id;
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.organisationName}</strong>
                      <div>
                        <small style={{ color: "var(--text-muted)" }}>
                          {item.organisationId}
                        </small>
                      </div>
                    </td>
                    <td>{item.planName}</td>
                    <td>{item.amount}</td>
                    <td>
                      <div>{item.method}</div>
                      <code>{item.reference}</code>
                    </td>
                    <td>{new Date(item.submittedAt).toLocaleString()}</td>
                    <td>
                      <input
                        placeholder="Review note"
                        value={notes[item.id] || ""}
                        onChange={(e) =>
                          setNotes((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                      />
                    </td>
                    <td>
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={busy}
                          onClick={() => void viewReceipt(item.receiptId)}
                        >
                          Receipt
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busy}
                          onClick={() => void onApprove(item)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busy}
                          onClick={() => void onReject(item)}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
