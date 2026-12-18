import BaseModal from "@components/ui/BaseModal";
import InteractiveIcon from "@components/ui/InteractiveIcon";
import { useMailData } from "@context/MailDataContext";
import { useMailUI } from "@context/MailUIContext";
import closeIconHover from "@images/close-icon-hover.svg";
import closeIcon from "@images/close-icon.svg";
import { verifyBoxName } from "@utils/emailUtil";
import { getCustomFolderIcon, getDefaultFolderIcon } from "@utils/folderIcons";
import { isFlagBoxName } from "@utils/flagUtil";
import { useState } from "react";
import SimpleBar from "simplebar-react";

interface MoveToFolderModalProps {
    modalId: string;
    zIndex: number;
    onSelectFolder: (folderName: string) => void | Promise<void>;
}

type FolderOption = {
    id: string;
    label: string;
    value: string;
    icon: string;
};

function MoveToFolderModal({ modalId, zIndex, onSelectFolder }: MoveToFolderModalProps) {
    const { closeModal } = useMailUI();
    const { sidebarState, boxName } = useMailData();
    const [isMoving, setIsMoving] = useState(false);

    const onClose = () => closeModal(modalId);

    const defaultFolders: FolderOption[] = (sidebarState.boxes || [])
        .filter(
            (box: any) =>
                box.value !== boxName &&
                // Starred / Important are views, not folders you can move into.
                !box.isVirtual &&
                !isFlagBoxName(box.value) &&
                !verifyBoxName(box.value, "draft") &&
                !verifyBoxName(box.value, "scheduled")
        )
        .map((box: any) => ({
            id: box.value,
            label: box.key,
            value: box.value,
            icon: getDefaultFolderIcon(box.key || box.value),
        }));

    const customFolders: FolderOption[] = (sidebarState.customBoxes || [])
        .filter((box: any) => box.value !== boxName && box.value?.value !== boxName)
        .map((box: any) => ({
            id: box.value?.value ?? box.value,
            label: box.key ?? box.value?.name,
            value: box.value?.value ?? box.value,
            icon: getCustomFolderIcon(box.value?.color),
        }));

    const localFolders: FolderOption[] = (sidebarState.localFolders || [])
        .filter((folder: any) => (folder.value || folder.key) !== boxName)
        .map((folder: any) => ({
            id: folder.folderId || folder.value || folder.key,
            label: folder.displayName || folder.key,
            value: folder.value || folder.key,
            icon: getCustomFolderIcon(folder.color),
        }));

    const handleSelect = async (folderValue: string) => {
        if (isMoving) return;
        setIsMoving(true);
        try {
            await onSelectFolder(folderValue);
            onClose();
        } catch (error) {
            console.error("Failed to move email:", error);
        } finally {
            setIsMoving(false);
        }
    };

    const hasResults = defaultFolders.length > 0 || customFolders.length > 0 || localFolders.length > 0;

    return (
        <BaseModal
            isOpen={true}
            onClose={onClose}
            zIndex={zIndex}
            className="move-to-folder-modal"
            closeOnBackdrop={true}
            closeOnEsc={true}
            draggable={false}
            showBackdrop={true}
            width="100%"
            maxWidth="100%"
            minWidth="100%"
        >
            <div className="move-to-folder-sheet">
                <div className="modal-header justify-content-end">
                    <h5 className="modal-title modal-title-center">Move to</h5>
                    <button
                        type="button"
                        className="btn-close hover-link btn icon-hover-effect"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <InteractiveIcon
                            defaultIcon={closeIcon}
                            hoverIcon={closeIconHover}
                            activeIcon=""
                            isActive={false}
                            alt="Close"
                            className="interactive-icon hover-image"
                            renderAs="img"
                            tooltip="Close"
                        />
                    </button>
                </div>

                <SimpleBar
                    className="move-to-folder-sheet__body"
                    autoHide={false}
                    forceVisible="y"
                >
                    {!hasResults && (
                        <div className="move-to-folder-sheet__empty">No folders found</div>
                    )}

                    {defaultFolders.length > 0 && (
                        <section className="move-to-folder-sheet__section">
                            <div className="move-to-folder-sheet__section-label">Default</div>
                            <ul className="move-to-folder-sheet__list">
                                {defaultFolders.map((folder) => (
                                    <li key={folder.id}>
                                        <button
                                            type="button"
                                            className="move-to-folder-sheet__item"
                                            disabled={isMoving}
                                            onClick={() => handleSelect(folder.value)}
                                        >
                                            <img src={folder.icon} alt="" />
                                            <span>{folder.label}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {customFolders.length > 0 && (
                        <section className="move-to-folder-sheet__section">
                            <div className="move-to-folder-sheet__section-label">Your folders</div>
                            <ul className="move-to-folder-sheet__list">
                                {customFolders.map((folder) => (
                                    <li key={folder.id}>
                                        <button
                                            type="button"
                                            className="move-to-folder-sheet__item"
                                            disabled={isMoving}
                                            onClick={() => handleSelect(folder.value)}
                                        >
                                            <img src={folder.icon} alt="" />
                                            <span>{folder.label}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {localFolders.length > 0 && (
                        <section className="move-to-folder-sheet__section">
                            <div className="move-to-folder-sheet__section-label">Archived Mail</div>
                            <ul className="move-to-folder-sheet__list">
                                {localFolders.map((folder) => (
                                    <li key={folder.id}>
                                        <button
                                            type="button"
                                            className="move-to-folder-sheet__item"
                                            disabled={isMoving}
                                            onClick={() => handleSelect(folder.value)}
                                        >
                                            <img src={folder.icon} alt="" />
                                            <span>{folder.label}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </SimpleBar>
            </div>
        </BaseModal>
    );
}

export default MoveToFolderModal;
