import InteractiveIcon from '@components/ui/InteractiveIcon';
import { useAdmin } from '@context/AdminDataContext';
import userManagementIconHover from '@images/add-pesion-icon-active.svg';
import userManagementIcon from '@images/add-pesion-icon.svg';
import clockIconHover from '@images/clock-icon-active.svg';
import clockIcon from '@images/clock-icon.svg';
import outsideMailIconHover from '@images/mail-icon-active.svg';
import outsideMailIcon from '@images/mail-icon.svg';
import settingsIconHover from '@images/setting-icon-active.svg';
import settingsIcon from '@images/setting-icon.svg';
import ruleViolationIconActive from '@images/rule-violation-icon-active.svg';
import ruleViolationIcon from '@images/rule-violation-icon.svg';
import ruleIcon from '@images/list-up-icon.svg';
import ruleIconActive from '@images/list-up-icon-hover.svg';
import forwardRequestIcon from '@images/arrow-uturn-right-icon.svg';
import forwardRequestIconActive from '@images/arrow-uturn-right-icon-hover.svg';
import { useLocation, useNavigate } from 'react-router-dom';

const AdminBottomNav = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { setAdminBoxTitle, setSettingPayLoad, setIsSidebarExpandedMobile, settingPayLoad, adminBasePath } = useAdmin();

    const isEditingUser = Boolean(settingPayLoad?.userId && !settingPayLoad?.isAdmin);
    const isOutside = location.pathname.includes('/outside-mail') && !location.pathname.includes('/out-of-hours-mail');
    const isOutOfHours = location.pathname.includes('/out-of-hours-mail');
    const isAiRule = location.pathname.includes('/ai-rule-mail');
    const isRuleForwarding = location.pathname.includes('/rule-forwarding');
    const isRules = location.pathname.endsWith('/rules');
    const isSettings = location.pathname.includes('/settings') && !isEditingUser;
    const isUsers = !isSettings && !isOutside && !isOutOfHours && !isAiRule && !isRules && !isRuleForwarding;

    const goUsers = () => {
        setIsSidebarExpandedMobile(false);
        setAdminBoxTitle('User Management');
        navigate(`${adminBasePath}/dashboard`);
    };

    const goOutside = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('External emails');
        navigate(`${adminBasePath}/outside-mail`);
    };

    const goOutOfHours = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('Out of Hours Emails');
        navigate(`${adminBasePath}/out-of-hours-mail`);
    };

    const goAiRule = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('Rule Violations');
        navigate(`${adminBasePath}/ai-rule-mail`);
    };

    const goRules = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('Rule');
        navigate(`${adminBasePath}/rules`);
    };

    const goRuleForwarding = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('Forward Requests');
        navigate(`${adminBasePath}/rule-forwarding`);
    };

    const goSettings = () => {
        setIsSidebarExpandedMobile(false);
        setSettingPayLoad({
            userId: null,
            role: 'admin',
            isAdmin: true,
        });
        setAdminBoxTitle('Settings');
        navigate(`${adminBasePath}/settings`);
    };

    return (
        <nav className="admin-bottom-nav" aria-label="Admin mobile navigation">
            <button
                type="button"
                className={`admin-bottom-nav__item ${isUsers ? 'active' : ''}`}
                onClick={goUsers}
            >
                <InteractiveIcon
                    defaultIcon={userManagementIcon}
                    activeIcon={userManagementIconHover}
                    isActive={isUsers}
                    alt="Users"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Users</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isOutside ? 'active' : ''}`}
                onClick={goOutside}
            >
                <InteractiveIcon
                    defaultIcon={outsideMailIcon}
                    activeIcon={outsideMailIconHover}
                    isActive={isOutside}
                    alt="Outside mail"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Outside</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isOutOfHours ? 'active' : ''}`}
                onClick={goOutOfHours}
            >
                <InteractiveIcon
                    defaultIcon={clockIcon}
                    activeIcon={clockIconHover}
                    isActive={isOutOfHours}
                    alt="Out of hours mail"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Hours</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isAiRule ? 'active' : ''}`}
                onClick={goAiRule}
            >
                <InteractiveIcon
                    defaultIcon={ruleViolationIcon}
                    activeIcon={ruleViolationIconActive}
                    isActive={isAiRule}
                    alt="Rule violation"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Violation</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isRules ? 'active' : ''}`}
                onClick={goRules}
            >
                <InteractiveIcon
                    defaultIcon={ruleIcon}
                    activeIcon={ruleIconActive}
                    isActive={isRules}
                    alt="Rule"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Rule</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isRuleForwarding ? 'active' : ''}`}
                onClick={goRuleForwarding}
            >
                <InteractiveIcon
                    defaultIcon={forwardRequestIcon}
                    activeIcon={forwardRequestIconActive}
                    isActive={isRuleForwarding}
                    alt="Forward Requests"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Forward</span>
            </button>
            <button
                type="button"
                className={`admin-bottom-nav__item ${isSettings ? 'active' : ''}`}
                onClick={goSettings}
            >
                <InteractiveIcon
                    defaultIcon={settingsIcon}
                    activeIcon={settingsIconHover}
                    isActive={isSettings}
                    alt="Settings"
                    className="interactive-icon hover-image"
                    renderAs="img"
                />
                <span>Settings</span>
            </button>
        </nav>
    );
};

export default AdminBottomNav;
