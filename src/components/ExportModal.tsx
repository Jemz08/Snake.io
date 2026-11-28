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
      title="Save backup"
      icon={<Download className="w-4 h-4" strokeWidth={1.75} />}
      maxWidthClass="max-w-md"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="ob-btn ob-btn-secondary w-full !h-9 text-xs"
        >
          Close
        </button>
      }
    >
      <div className="p-4 sm:p-5">
        <div className="ob-panel-inset p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-[#EEF2F7] text-sm font-medium">
            <HardDrive className="w-4 h-4 text-[#99A4B3] shrink-0" strokeWidth={1.75} />
            <span>Profile snapshot (.json)</span>
          </div>
          <p className="text-xs text-[#99A4B3] leading-relaxed">
            Exports callsign <span className="text-[#EEF2F7] font-medium">{profile.name}</span>,{' '}
            <span className="font-num text-[#E8A32A]">${profile.coins.toLocaleString()}</span> cash
            balance, {profile.unlockedSkinIds.length} unlocked skins, trails, and pass progress.
          </p>
          <button
            type="button"
            onClick={handleDownloadSave}
            className="ob-btn ob-btn-primary chamfer-sm w-full !h-10 text-sm"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Download profile JSON</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
