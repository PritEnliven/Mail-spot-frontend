export interface RulePerson {
    id: string;
    name: string;
    email: string;
    initial: string;
}

export interface RuleGroup {
    id: string;
    name: string;
    memberCount: number;
    violationCount: number;
    rulePrompt: string;
    members: RulePerson[];
    memberIds?: string[];
}

export interface ActiveGroupRule {
    id: string;
    prompt: string;
    groupIds: string[];
    groups: RuleGroup[];
    excludedUserIds: string[];
    excludedUsers: RulePerson[];
    includeFutureMembers: boolean;
}

export interface GroupRulePreview {
    monitoredCount: number;
    previewUsers: RulePerson[];
    remainingCount: number;
    duplicateSummary: string;
}

export const apiErrorMessage = (response: any, fallback: string): string =>
    response?.data?.error || response?.data?.message || response?.message || response?.error || fallback;

export const isSuccess = (response: any): boolean => {
    const status = Number(response?.statusCode);
    return !response?.statusCode || status === 200 || status === 201;
};

const asText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export const readId = (raw: any): string => asText(raw?.id) || asText(raw?._id) || asText(raw?.userId);

const readRecord = (response: any): any => {
    const data = response?.data;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (data.group && typeof data.group === 'object') return data.group;
        if (data.rule && typeof data.rule === 'object') return data.rule;
        return data;
    }
    return response ?? {};
};

const readArray = (source: any, keys: string[]): any[] => {
    if (Array.isArray(source)) return source;
    for (const key of keys) {
        if (Array.isArray(source?.[key])) return source[key];
    }
    return [];
};

export const normalizePerson = (raw: any): RulePerson | null => {
    const id = readId(raw);
    if (!id) return null;
    const name = asText(raw?.name) || asText(raw?.userName) || asText(raw?.username);
    const email = asText(raw?.email);
    const initialSource = asText(raw?.initial);
    return {
        id,
        name: name || email || 'User',
        email,
        initial: (initialSource || name || email || 'U').charAt(0).toUpperCase(),
    };
};

export const normalizeGroup = (raw: any): RuleGroup | null => {
    const id = readId(raw);
    if (!id) return null;
    const rawMembers = readArray(raw, ['members', 'users']);
    const members = rawMembers.map(normalizePerson).filter((person): person is RulePerson => !!person);
    const memberIds = Array.from(new Set([
        ...members.map((member) => member.id),
        ...readArray(raw, ['memberIds']).map((value) => asText(value)).filter(Boolean),
        ...rawMembers.map((value) => (typeof value === 'string' ? value.trim() : '')).filter(Boolean),
    ]));
    const memberCount = Number(raw?.memberCount ?? raw?.membersCount ?? (members.length || memberIds.length));
    const violationCount = Number(raw?.violationCount ?? raw?.violations ?? 0);
    return {
        id,
        name: asText(raw?.name) || 'Group',
        memberCount: Number.isFinite(memberCount) ? memberCount : (members.length || memberIds.length),
        violationCount: Number.isFinite(violationCount) ? violationCount : 0,
        rulePrompt: asText(raw?.rulePrompt) || asText(raw?.prompt) || asText(raw?.rule?.prompt),
        members,
        memberIds,
    };
};

export const readGroups = (response: any): { groups: RuleGroup[]; total: number } => {
    const data = response?.data;
    const source = Array.isArray(data) ? data : (data ?? {});
    const groups = readArray(source, ['groups', 'items']).map(normalizeGroup).filter((group): group is RuleGroup => !!group);
    const total = Number(source?.total ?? groups.length);
    return { groups, total: Number.isFinite(total) ? total : groups.length };
};

export const readPeople = (response: any): RulePerson[] => {
    const data = response?.data;
    const source = Array.isArray(data) ? data : (data ?? {});
    return readArray(source, ['users', 'members', 'items'])
        .map(normalizePerson)
        .filter((person): person is RulePerson => !!person);
};

export const readGroupDetail = (response: any): RuleGroup | null => {
    const data = response?.data;
    const envelope = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    const groupSource = envelope.group && typeof envelope.group === 'object' ? envelope.group : readRecord(response);
    const rule = (groupSource?.rule && typeof groupSource.rule === 'object' ? groupSource.rule : null)
        || (envelope.rule && typeof envelope.rule === 'object' ? envelope.rule : null);
    const members = Array.isArray(groupSource?.members)
        ? groupSource.members
        : Array.isArray(groupSource?.users)
            ? groupSource.users
            : Array.isArray(envelope.members)
                ? envelope.members
                : Array.isArray(envelope.users)
                    ? envelope.users
                    : undefined;
    const memberIds = Array.isArray(groupSource?.memberIds)
        ? groupSource.memberIds
        : Array.isArray(envelope.memberIds)
            ? envelope.memberIds
            : undefined;
    return normalizeGroup({
        ...groupSource,
        ...(members ? { members } : {}),
        ...(memberIds ? { memberIds } : {}),
        rulePrompt: groupSource?.rulePrompt || groupSource?.prompt || envelope.rulePrompt || rule?.prompt,
        rule,
    });
};

export const readActiveRule = (response: any): ActiveGroupRule | null => {
    if (response?.statusCode === 404) return null;
    const raw = readRecord(response);
    const prompt = asText(raw?.prompt) || asText(raw?.aiRulePrompt) || asText(raw?.rulePrompt);
    const id = readId(raw);
    const groups = readArray(raw, ['groups']).map(normalizeGroup).filter((group): group is RuleGroup => !!group);
    const groupIds = readArray(raw, ['groupIds']).map((value) => asText(value)).filter(Boolean);
    const excludedUsers = readArray(raw, ['excludedUsers', 'excluded']).map(normalizePerson).filter((person): person is RulePerson => !!person);
    const excludedUserIds = readArray(raw, ['excludedUserIds']).map((value) => asText(value)).filter(Boolean);
    if (!id && !prompt && groups.length === 0 && groupIds.length === 0) return null;
    return {
        id,
        prompt,
        groupIds: groupIds.length ? groupIds : groups.map((group) => group.id),
        groups,
        excludedUserIds: excludedUserIds.length ? excludedUserIds : excludedUsers.map((person) => person.id),
        excludedUsers,
        includeFutureMembers: raw?.includeFutureMembers !== false,
    };
};

export const readPreview = (response: any): GroupRulePreview => {
    const raw = readRecord(response);
    const previewUsers = readArray(raw, ['previewUsers', 'users']).map(normalizePerson).filter((person): person is RulePerson => !!person);
    const monitoredCount = Number(raw?.monitoredCount ?? previewUsers.length);
    const remainingCount = Number(raw?.remainingCount ?? 0);
    return {
        monitoredCount: Number.isFinite(monitoredCount) ? monitoredCount : previewUsers.length,
        previewUsers,
        remainingCount: Number.isFinite(remainingCount) ? remainingCount : 0,
        duplicateSummary: asText(raw?.duplicateSummary),
    };
};
