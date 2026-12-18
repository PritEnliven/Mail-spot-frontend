import draftIcon from "@images/draft-icon.svg";
import folderBrightBlueIcon from "@images/folder-bright-blue-icon.svg";
import folderDarkIcon from "@images/folder-dark-icon.svg";
import folderDeepRoyalBlueIcon from "@images/folder-deep-royal-blue-icon.svg";
import folderGrayIcon from "@images/folder-gray-icon.svg";
import folderGreenDarkIcon from "@images/folder-green-dark-icon.svg";
import folderGreenLiteIcon from "@images/folder-green-lite-icon.svg";
import folderOrangeIcon from "@images/folder-orange-icon.svg";
import folderPinkIcon from "@images/folder-pink-icon.svg";
import folderRedIcon from "@images/folder-red-icon.svg";
import folderYellowIcon from "@images/folder-yellow-icon.svg";
import importantIcon from "@images/important-icon.svg";
import inboxIcon from "@images/inbox-icon.svg";
import junkIcon from "@images/junk-icon.svg";
import sendIcon from "@images/send-icon.svg";
import starredIcon from "@images/starred-icon.svg";
import trashIcon from "@images/trash-icon.svg";
import { verifyBoxName } from "@utils/emailUtil";

/** Folder colour (as saved on custom / archive folders) → coloured folder icon. */
const CUSTOM_FOLDER_COLOR_MAP: Record<string, string> = {
    "#212121": folderDarkIcon,
    "#EA3843": folderRedIcon,
    "#808080": folderGrayIcon,
    "#FF8A00": folderOrangeIcon,
    "#FF5BA0": folderPinkIcon,
    "#FFB800": folderYellowIcon,
    "#263DB8": folderDeepRoyalBlueIcon,
    "#49BA14": folderGreenLiteIcon,
    "#00A3EF": folderBrightBlueIcon,
    "#398415": folderGreenDarkIcon,
};

/** Icon for a system folder (Inbox, Sent, Spam, Trash...), by its name or box value. */
export function getDefaultFolderIcon(labelOrValue: string) {
    if (verifyBoxName(labelOrValue, "inbox")) return inboxIcon;
    if (verifyBoxName(labelOrValue, "sent")) return sendIcon;
    if (verifyBoxName(labelOrValue, "junk") || verifyBoxName(labelOrValue, "spam")) return junkIcon;
    if (verifyBoxName(labelOrValue, "trash")) return trashIcon;
    if (verifyBoxName(labelOrValue, "draft")) return draftIcon;
    if (verifyBoxName(labelOrValue, "important")) return importantIcon;
    if (verifyBoxName(labelOrValue, "starred")) return starredIcon;
    return folderGrayIcon;
}

/** Icon for a custom or archive folder, by its colour. */
export function getCustomFolderIcon(color?: string | null) {
    if (!color) return folderOrangeIcon;
    return CUSTOM_FOLDER_COLOR_MAP[color] || folderOrangeIcon;
}
