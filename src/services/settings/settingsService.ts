import { deleteData, getData, postData } from '../apiService';

interface saveSettingsPayload {
    undoSendPeriod: number
    pageSize: number
    signatureBody: string;
    signatureId: string;
    enableSignature: boolean;
    enableReplyForwardUse: boolean;
    threadView: boolean;
    downloadLocation: string;
    notification: boolean;
    recoveryEmail: string;
}

interface createSignatureNamePayload {
    isEdit: boolean;
    signatureId?: string;
    signatureName: string;
    setDefaultSignature: boolean;
    signatureBody?: string;
}

interface deleteSignaturePayload {
    signatureId: string;
}

interface deleteRulePayload {
    ruleId: string;
}

interface reRequestRuleForwardPayload {
    ruleId: string;
    email: string;
}

interface editRulePayload {
    ruleId: string;
    name: string;
    conditions: unknown[];
    actions: unknown[];
    description?: string;
    logic?: 'AND' | 'OR';
    order?: number;
    stopProcessingMore?: boolean;
    isActive?: boolean;
    trigger?: string;
}

interface updateShortcutPayload {
    id: string;
    shortcut: string;
}

async function getSettings() {
    try {
        const response = await getData('email/get-settings');
        return response;
    } catch (error: any) {
        return error;
    }
}

async function saveSettings(payload: saveSettingsPayload) {
    try {
        const response = await postData('email/save-settings', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function createSignatureName(payload: createSignatureNamePayload) {
    try {
        const response = await postData('email/save-signature-name', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function deleteSignature(payload: deleteSignaturePayload) {
    try {
        const response = await deleteData(`email/delete-signature/${payload.signatureId}`, {});
        return response;
    } catch (error: any) {
        return error;
    }
}

async function getAllRules() {
    try {
        const response = await getData('rule/getAllRules');
        return response;
    } catch (error: any) {
        return error;
    }
}

async function deleteRule(payload: deleteRulePayload) {
    try {
        const response = await postData('rule/deleteRule', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function editRule(payload: editRulePayload) {
    try {
        const response = await postData('rule/editRule', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function reRequestRuleForward(payload: reRequestRuleForwardPayload) {
    try {
        const response = await postData('rule/reRequestForward', payload);
        return response;
    } catch (error: any) {
        return error;
    }
}

async function getSignatureForActions() {
    try {
        const response = await getData('email/get-signature', {
            headers: {
                module: 'compose'
            }
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function getAllSignatures() {
    try {
        const response = await getData('email/get-signatures', {
            headers: {
                module: 'compose'
            }
        });
        return response;
    } catch (error: any) {
        return error;
    }
}

async function getUserPermissions() {
    try {
        const response = await getData('email/get-permissions');
        return response;
    } catch (error: any) {
        return error;
    }
}

async function updateShortcut(data: updateShortcutPayload) {
    try {
        const response = await postData('email/update-shortcut', data);
        return response;
    } catch (error: any) {
        return error;
    }
}

export {
    createSignatureName, deleteRule, deleteSignature,
    editRule,
    getAllRules,
    getAllSignatures, getSettings, getSignatureForActions,
    getUserPermissions, reRequestRuleForward, saveSettings,
    updateShortcut
};
