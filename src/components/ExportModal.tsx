import React from 'react';
import { PlayerProfile } from '../types';
import { Download, HardDrive } from 'lucide-react';
import { playCashSound } from '../utils/audio';
import { ModalShell } from './ui/OrdnancePrimitives';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, profile }) => {
  if (!isOpen) return null;

  const handleDownloadSave = () => {
    playCashSound();
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(profile, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `snake-io-profile-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <ModalShell
      id="export-modal"
      title="Save Backup"
      subtitle="Export your local profile, cash, and unlocked gear"
      icon={<Download className="w-5 h-5" />}
      maxWidthClass="max-w-md"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="ob-btn ob-btn-secondary w-full !min-h-[38px] text-xs"
        >
          Close
        </button>
      }
    >
      <div className="p-4 sm:p-5 space-y-4">
        <div className="ob-panel-inset p-4 space-y-3">
          <div className="flex items-center gap-2 text-[#F5A623] font-display text-sm font-bold uppercase">
            <HardDrive className="w-4 h-4 shrink-0" />
            <span>Profile Snapshot (.JSON)</span>
          </div>
          <p className="text-xs text-[#98A3B3] leading-relaxed">
            Exports callsign <strong className="text-[#F1F3F5]">{profile.name}</strong>,{' '}
            <strong className="font-num text-[#F5A623]">${profile.coins.toLocaleString()}</strong>{' '}
            cash balance, {profile.unlockedSkinIds.length} unlocked skins, trails, and pass progress.
          </p>
          <button
            type="button"
            onClick={handleDownloadSave}
            className="ob-btn ob-btn-primary w-full !min-h-[44px] text-sm"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download Profile JSON</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
