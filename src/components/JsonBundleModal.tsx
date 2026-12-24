import React from 'react';
import { Button, FormField, ModalDialog, TextAreaInput } from './ui';

interface JsonBundleModalProps {
  open: boolean;
  draft: string;
  error: string | null;
  isBusy: boolean;
  onDraftChange: (value: string) => void;
  onLoadRemoteConfig: () => void;
  onApply: () => void;
  onClose: () => void;
}

export const JsonBundleModal: React.FC<JsonBundleModalProps> = ({
  open,
  draft,
  error,
  isBusy,
  onDraftChange,
  onLoadRemoteConfig,
  onApply,
  onClose,
}) => {
  const headerActions = (
    <Button
      size="sm"
      disabled={isBusy}
      onClick={onLoadRemoteConfig}
      className="text-xs px-2"
    >
      Load Remote Config
    </Button>
  );

  const footer = (
    <>
      <Button size="md" onClick={onClose} className="px-3">
        Cancel
      </Button>
      <Button variant="primary" size="md" onClick={onApply} className="px-3">
        Apply Bundle
      </Button>
    </>
  );

  return (
    <ModalDialog
      open={open}
      title="Project JSON Bundle"
      maxWidthClassName="max-w-2xl"
      headerActions={headerActions}
      footer={footer}
      onClose={onClose}
    >
      <FormField label="JSON Bundle" error={error}>
        <TextAreaInput
          rows={18}
          className="font-mono text-xs bg-slate-950 border-slate-800 p-3"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
        />
      </FormField>
    </ModalDialog>
  );
};