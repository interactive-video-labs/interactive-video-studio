import React from 'react';
import { Button, FormField, ModalDialog, TextInput } from './ui';

interface BackendSyncModalProps {
  open: boolean;
  baseUrl: string;
  projectId: string;
  sessionId: string;
  authToken: string;
  isBusy: boolean;
  onBaseUrlChange: (value: string) => void;
  onProjectIdChange: (value: string) => void;
  onSessionIdChange: (value: string) => void;
  onAuthTokenChange: (value: string) => void;
  onLoadProject: () => void;
  onSaveProject: () => void;
  onClose: () => void;
}

export const BackendSyncModal: React.FC<BackendSyncModalProps> = ({
  open,
  baseUrl,
  projectId,
  sessionId,
  authToken,
  isBusy,
  onBaseUrlChange,
  onProjectIdChange,
  onSessionIdChange,
  onAuthTokenChange,
  onLoadProject,
  onSaveProject,
  onClose,
}) => {
  const footer = (
    <>
      <Button
        size="md"
        disabled={isBusy}
        onClick={onLoadProject}
        className="px-3"
      >
        Load Project
      </Button>
      <Button
        variant="success"
        size="md"
        disabled={isBusy}
        onClick={onSaveProject}
        className="px-3"
      >
        Save Project
      </Button>
    </>
  );

  return (
    <ModalDialog
      open={open}
      title="Backend Sync (FastAPI / Flask)"
      maxWidthClassName="max-w-md"
      footer={footer}
      onClose={onClose}
    >
      <FormField
        label="Base URL"
        hint="Blank uses the development proxy to http://localhost:8000."
      >
        <TextInput
          type="url"
          className="px-2.5"
          value={baseUrl}
          onChange={(e) => onBaseUrlChange(e.target.value)}
          placeholder="Leave blank to use the local Vite proxy"
        />
      </FormField>

      <div className="grid grid-cols-2 gap-2">
        <FormField label="Project ID">
          <TextInput
            type="text"
            className="px-2.5 font-mono"
            value={projectId}
            onChange={(e) => onProjectIdChange(e.target.value)}
          />
        </FormField>

        <FormField label="Preview Session ID">
          <TextInput
            type="text"
            className="px-2.5 font-mono"
            value={sessionId}
            onChange={(e) => onSessionIdChange(e.target.value)}
          />
        </FormField>
      </div>

      <FormField label="Bearer Token (optional)">
        <TextInput
          type="password"
          className="px-2.5"
          value={authToken}
          onChange={(e) => onAuthTokenChange(e.target.value)}
        />
      </FormField>
    </ModalDialog>
  );
};