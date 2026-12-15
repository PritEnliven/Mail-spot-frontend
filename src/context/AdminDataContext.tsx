import userManagementIconHover from "@images/add-pesion-icon-active.svg";
import userManagementIcon from "@images/add-pesion-icon.svg";
import outHoursEmailsIconActive from "@images/out-hours-emails-icon-active.svg";
import outHoursEmailsIcon from "@images/out-hours-emails-icon.svg";
import outsideMailIconHover from "@images/external-emails-icon-active.svg";
import outsideMailIcon from "@images/external-emails-icon.svg";
import settingsIconHover from "@images/setting-icon-active.svg";
import settingsIcon from "@images/setting-icon.svg";
import ruleViolationIconActive from "@images/rule-violations-icon-active.svg";
import ruleViolationIcon from "@images/rule-violations-icon.svg";
import ruleIcon from "@images/rules-icon.svg";
import ruleIconActive from "@images/rules-icon-active.svg";
import forwardRequestIcon from "@images/arrow-uturn-right-icon.svg";
import forwardRequestIconActive from "@images/arrow-uturn-right-icon-hover.svg";
import { setAdminApiMode } from "@utils/adminScope";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface AdminSettingsType {
    userId: string | null;
    role: string;
    isAdmin: boolean;
}

const sidebarOptions = [
    {
        id: 'userManagement',
        label: 'User Management',
        icon: userManagementIcon,
        activeIcon: userManagementIconHover,
        boxKey: 'userManagement'
    },
    {
        id: 'outOfHoursMail',
        label: 'Out of Hours Emails',
        icon: outHoursEmailsIcon,
        activeIcon: outHoursEmailsIconActive,
        boxKey: 'outOfHoursMail'
    },
    {
        id: 'outsideMail',
        label: 'External emails',
        icon: outsideMailIcon,
        activeIcon: outsideMailIconHover,
        boxKey: 'outsideMail'
    },    
    {
        id: 'aiRuleMail',
        label: 'Rule Violations',
        icon: ruleViolationIcon,
        activeIcon: ruleViolationIconActive,
        boxKey: 'aiRuleMail'
    },
    {
        id: 'rules',
        label: 'Rule',
        icon: ruleIcon,
        activeIcon: ruleIconActive,
        boxKey: 'rules'
    },
    {
        id: 'ruleForwarding',
        label: 'Forward Requests',
        icon: forwardRequestIcon,
        activeIcon: forwardRequestIconActive,
        boxKey: 'ruleForwarding'
    },
    {
        id: 'settings',
        label: 'Settings',
        icon: settingsIcon,
        activeIcon: settingsIconHover,
        boxKey: 'settings'
    }
]


interface ProfileContextType {
    profileName: string;
    setProfileName: (name: string) => void;
    profileEmail: string;
    setProfileEmail: (email: string) => void;
    profileInitial: string;
    setProfileInitial: (initial: string) => void;
    updateProfile: (name: string, email: string) => void;
    isSidebarOpen: boolean;
    setIsSidebarOpen: (open: boolean) => void;
    isSidebarExpandedMobile: boolean;
    setIsSidebarExpandedMobile: (open: boolean) => void;
    adminSidebarItems: any;
    setAdminSidebarItems: (items: any) => void;
    adminBoxTitle: string;
    setAdminBoxTitle: (title: string) => void;
    settingPayLoad: AdminSettingsType | null;
    setSettingPayLoad: (payLoad: AdminSettingsType | {
        userId: string;
        role: string;
        isAdmin: boolean | true;
    }) => void;
    isOrgPanel: boolean;
    adminBasePath: string;
}

const AdminContext = createContext<ProfileContextType | undefined>(undefined);

export const AdminProvider = ({
    children,
    variant = 'platform',
}: {
    children: ReactNode;
    variant?: 'platform' | 'org';
}) => {
    const isOrgPanel = variant === 'org';
    const adminBasePath = isOrgPanel ? '/org-admin' : '/admin';
    setAdminApiMode(isOrgPanel ? 'org' : 'global');
    const [profileName, setProfileName] = useState("Admin");
    const [profileEmail, setProfileEmail] = useState("admin@example.com");
    const [profileInitial, setProfileInitial] = useState("AD");
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isSidebarExpandedMobile, setIsSidebarExpandedMobile] = useState(false);
    const [adminSidebarItems, setAdminSidebarItems] = useState(sidebarOptions);
    const [adminBoxTitle, setAdminBoxTitle] = useState('User Management');
    const [settingPayLoad, setSettingPayLoad] = useState<AdminSettingsType | null>({
        userId: null,
        role : 'admin',
        isAdmin: true
    });

    useEffect(() => {
        setAdminApiMode(isOrgPanel ? 'org' : 'global');
        return () => setAdminApiMode('global');
    }, [isOrgPanel]);

    useEffect(() => {
        if (profileName) {
            const names = profileName.split(' ');
            const initial = names.length > 1
                ? `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase()
                : profileName.slice(0, 2).toUpperCase();
            setProfileInitial(initial);
        }
    }, [profileName]);

    const updateProfile = (name: string, email: string) => {
        setProfileName(name);
        setProfileEmail(email);
    };

    return (
        <AdminContext.Provider
            value={{
                profileName,
                setProfileName,
                profileEmail,
                setProfileEmail,
                profileInitial,
                setProfileInitial,
                updateProfile,
                isSidebarOpen,
                setIsSidebarOpen,
                isSidebarExpandedMobile,
                setIsSidebarExpandedMobile,
                adminSidebarItems,
                setAdminSidebarItems,
                adminBoxTitle,
                setAdminBoxTitle,
                settingPayLoad,
                setSettingPayLoad,
                isOrgPanel,
                adminBasePath,
            }}
        >
            {children}
        </AdminContext.Provider>
    );
};

export const useAdmin = (): ProfileContextType => {
    const context = useContext(AdminContext);
    if (!context) {
        throw new Error('useProfile must be used within a ProfileProvider');
    }
    return context;
};