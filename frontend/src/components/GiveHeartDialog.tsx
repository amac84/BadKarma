import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Combobox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Option,
  Radio,
  RadioGroup,
  Spinner,
  Text,
  Textarea,
} from '@fluentui/react-components';
import { Heart24Regular } from '@fluentui/react-icons';

import { errorMessage } from '../api/client';
import { heartsApi } from '../api/hearts';
import { settingsApi } from '../api/settings';
import type { HeartValue, User } from '../api/types';
import { usersApi } from '../api/users';
import { useAppToast } from './AppToastProvider';

const VALUES: Array<{ value: HeartValue; description: string }> = [
  { value: 'Ownership', description: 'Taking responsibility and following through.' },
  { value: 'Kaizen', description: 'Continuously improving how the team works.' },
  { value: 'Support', description: 'Helping teammates succeed.' },
  { value: 'Mastery', description: 'Demonstrating expertise and growing skills.' },
];

interface GiveHeartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export default function GiveHeartDialog({
  open,
  onOpenChange,
  onCreated,
}: GiveHeartDialogProps) {
  const notify = useAppToast();
  const [users, setUsers] = useState<User[]>([]);
  const [giverId, setGiverId] = useState<number | null>(null);
  const [recipientId, setRecipientId] = useState<number | null>(null);
  const [value, setValue] = useState<HeartValue>('Ownership');
  const [reason, setReason] = useState('');
  const [reasonRequired, setReasonRequired] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      usersApi.list(controller.signal),
      settingsApi.getAll(controller.signal),
    ])
      .then(([loadedUsers, settings]) => {
        setUsers(loadedUsers);
        setReasonRequired(settings.global_settings.mandatory_reason);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setLoadError(errorMessage(error));
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [open]);

  const giver = useMemo(() => users.find((user) => user.id === giverId), [giverId, users]);
  const recipient = useMemo(
    () => users.find((user) => user.id === recipientId),
    [recipientId, users],
  );
  const cleanReason = reason.trim();
  const reasonInvalid = reasonRequired && cleanReason.length === 0;
  const canSubmit =
    giverId !== null &&
    recipientId !== null &&
    giverId !== recipientId &&
    !reasonInvalid &&
    !submitting;

  const reset = () => {
    setGiverId(null);
    setRecipientId(null);
    setValue('Ownership');
    setReason('');
    setSubmitError(null);
  };

  const close = () => {
    if (submitting) return;
    onOpenChange(false);
    reset();
  };

  const submit = async () => {
    if (!canSubmit || giverId === null || recipientId === null) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await heartsApi.create({
        giver_id: giverId,
        recipient_id: recipientId,
        value,
        reason: cleanReason || null,
      });
      notify('Heart sent', `${recipient?.name ?? 'Your teammate'} was recognized.`, 'success');
      onCreated?.();
      reset();
      onOpenChange(false);
    } catch (error) {
      const message = errorMessage(error);
      setSubmitError(message);
      notify('Heart could not be sent', message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(_, data) => !data.open && close()}>
      <DialogSurface aria-describedby="give-heart-description">
        <DialogBody>
          <DialogTitle>Give a Heart</DialogTitle>
          <DialogContent className="give-heart-form">
            <Text id="give-heart-description">
              Recognize a teammate for demonstrating a Treewalk value.
            </Text>
            {loading && <Spinner label="Loading team members" />}
            {loadError && <Text role="alert">{loadError}</Text>}
            {!loading && !loadError && (
              <>
                <Field label="Given by" required>
                  <Combobox
                    placeholder="Search for the giver"
                    value={giver?.name ?? ''}
                    selectedOptions={giverId === null ? [] : [String(giverId)]}
                    onOptionSelect={(_, data) => {
                      setGiverId(data.optionValue ? Number(data.optionValue) : null);
                      if (Number(data.optionValue) === recipientId) setRecipientId(null);
                    }}
                  >
                    {users.map((user) => (
                      <Option key={user.id} value={String(user.id)} text={user.name}>
                        {user.name} ({user.email})
                      </Option>
                    ))}
                  </Combobox>
                </Field>
                <Field
                  label="Recipient"
                  required
                  validationMessage={
                    giverId !== null && recipientId === giverId
                      ? 'Choose someone other than the giver.'
                      : undefined
                  }
                  validationState={recipientId === giverId && giverId !== null ? 'error' : 'none'}
                >
                  <Combobox
                    placeholder="Search for a teammate"
                    value={recipient?.name ?? ''}
                    selectedOptions={recipientId === null ? [] : [String(recipientId)]}
                    onOptionSelect={(_, data) =>
                      setRecipientId(data.optionValue ? Number(data.optionValue) : null)
                    }
                  >
                    {users
                      .filter((user) => user.id !== giverId)
                      .map((user) => (
                        <Option key={user.id} value={String(user.id)} text={user.name}>
                          {user.name} ({user.email})
                        </Option>
                      ))}
                  </Combobox>
                </Field>
                <Field label="Treewalk value" required>
                  <RadioGroup
                    value={value}
                    onChange={(_, data) => setValue(data.value as HeartValue)}
                  >
                    {VALUES.map((item) => (
                      <Radio
                        key={item.value}
                        value={item.value}
                        label={`${item.value} — ${item.description}`}
                      />
                    ))}
                  </RadioGroup>
                </Field>
                <Field
                  label="Reason"
                  required={reasonRequired}
                  hint={`${reason.length}/500 characters`}
                  validationMessage={reasonInvalid && reason.length > 0 ? 'Enter a reason.' : undefined}
                  validationState={reasonInvalid && reason.length > 0 ? 'error' : 'none'}
                >
                  <Textarea
                    value={reason}
                    maxLength={500}
                    resize="vertical"
                    placeholder="What did this teammate do?"
                    onChange={(_, data) => setReason(data.value)}
                  />
                </Field>
              </>
            )}
            {submitError && <Text role="alert">{submitError}</Text>}
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={close} disabled={submitting}>
              Cancel
            </Button>
            <Button
              appearance="primary"
              icon={submitting ? <Spinner size="tiny" /> : <Heart24Regular />}
              disabled={!canSubmit || loading || Boolean(loadError)}
              onClick={submit}
            >
              {submitting ? 'Sending…' : 'Give Heart'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
