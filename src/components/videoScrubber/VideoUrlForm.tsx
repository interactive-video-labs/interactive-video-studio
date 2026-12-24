import React from 'react';
import { Button, TextInput } from '../ui';

interface VideoUrlFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitUrl: (url: string) => void;
}

export const VideoUrlForm: React.FC<VideoUrlFormProps> = ({
  value,
  onChange,
  onSubmitUrl,
}) => (
  <form
    className="flex gap-1.5 text-xs"
    onSubmit={(e) => {
      e.preventDefault();
      const url = value.trim();
      if (url) onSubmitUrl(url);
    }}
  >
    <TextInput
      type="text"
      aria-label="Video URL"
      placeholder="Enter video URL..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-w-0 flex-1 bg-[#040b0e] border-[#2b545e] focus:border-teal-400"
    />
    <Button
      type="submit"
      size="md"
      disabled={!value.trim()}
      className="ivlabs-btn-secondary disabled:opacity-50"
    >
      Load URL
    </Button>
  </form>
);