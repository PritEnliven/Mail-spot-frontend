import type { Signature } from "@features/settings/settings.schema"
import InteractiveIcon from "@components/ui/InteractiveIcon"
import viewIcon from "@images/view-icon.svg"
import viewIconHover from "@images/view-icon-hover.svg"
import editIcon from "@images/edit2-icon.svg"
import editIconHover from "@images/edit2-icon-hover.svg"
import deleteIcon from "@images/trash-icon.svg"
import deleteIconHover from "@images/trash-icon-hover.svg"

interface SignatureListProps {
    signatures: Signature[],
    selectedSignatureId: string | null,
    onSelect: (id: string) => void,
    onEdit: (id: string) => void,
    onDelete: (id: string) => void,
    emptyText?: string,
}

function SignatureList({
    signatures,
    selectedSignatureId,
    onSelect,
    onEdit,
    onDelete,
    emptyText = "No signatures found" }: SignatureListProps) {
    if (signatures.length === 0) {
        return (
            <tr className="signature-empty-row">
                <td colSpan={4} className="text-center">{emptyText}</td>
            </tr>
        );
    }

    return (
        <>
            {signatures.map((signature, index) => (
                <tr className={`blue-line-aft ${signature.id === selectedSignatureId ? "active" : ""}`}
                    key={signature.id}
                    onClick={(e) => {
                        if (!(e.target as Element).closest('a, button')) {
                            onSelect(signature.id);
                        }
                    }}>
                    <td className="signature-col-no">{index + 1}</td>
                    <td className="signature-col-title">{signature.name}</td>
                    <td className="signature-col-badge">
                        {signature.isDefault ?
                            <div className="Default-label">
                                <span className="Default-label-dot"></span>
                                <span>Default</span>
                            </div> : null}
                    </td>
                    <td className="signature-col-action">
                        <div className="settings-row-actions">
                            <a
                                onClick={() => onSelect(signature.id)}
                                className="hover-link d-flex align-items-center"
                            >
                                <InteractiveIcon
                                    defaultIcon={viewIcon}
                                    hoverIcon={viewIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="View"
                                />
                            </a>
                            <a
                                onClick={() => onEdit(signature.id)}
                                className="hover-link d-flex align-items-center"
                            >
                                <InteractiveIcon
                                    defaultIcon={editIcon}
                                    hoverIcon={editIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Edit"
                                />
                            </a>
                            <a
                                onClick={() => onDelete(signature.id)}
                                className="hover-link d-flex align-items-center"
                            >
                                <InteractiveIcon
                                    defaultIcon={deleteIcon}
                                    hoverIcon={deleteIconHover}
                                    activeIcon=""
                                    isActive={false}
                                    alt=""
                                    className="interactive-icon hover-image"
                                    renderAs="img"
                                    tooltip="Delete"
                                />
                            </a>
                        </div>
                    </td>
                </tr>
            ))}
        </>
    )
}

export default SignatureList;
