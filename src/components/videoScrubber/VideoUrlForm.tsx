import React from 'react';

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
    <input
      type="text"
      aria-label="Video URL"
      placeholder="Enter video URL..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-w-0 flex-1 bg-[#040b0e] border border-[#2b545e] focus:border-teal-400 focus:outline-none rounded px-2 py-1.5 text-slate-100"
    />
    <button
      type="submit"
      disabled={!value.trim()}
      className="ivlabs-btn-secondary disabled:opacity-50"
    >
      Load URL
    </button>
  </form>
);