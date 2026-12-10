// // import ActionCell from '@components/ui/AdminDashboard/ActionCell';
// // import StatusCell from "@components/ui/AdminDashboard/StatusCell";
// // import UserCell from '@components/ui/AdminDashboard/UserCell';
// // import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// // import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// // import { decodeJwt, useAuth } from "@context/AuthContext";
// // import { useAdmin } from "@context/AdminDataContext";
// // import { useAdminUI } from "@context/AdminUIContext";
// // import { useScreen } from "@context/ScreenContext";
// // import AppLoader from '@components/layout/AppLoader';
// // import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
// // import chevronLeftIconBig from "@images/chevron-left-icon-big.svg";
// // import chevronRightIconBig from "@images/chevron-right-icon-big.svg";
// // import searchIcon from "@images/search-icon.svg";
// // import { adminGetUserList, deleteUser, getAdminSettings, loginAdminAsUser } from '@services/adminService/adminService';
// // import { AddUserModal, CsvImportModal } from '@features/orgAdmin/OrgAdminPanel';
// // import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
// // import { AgGridReact } from 'ag-grid-react';
// // import { useCallback, useEffect, useRef, useState } from 'react';
// // import { useNavigate } from 'react-router-dom';

// // ModuleRegistry.registerModules([AllCommunityModule]);

// // const firstDefined = (source: any, keys: string[]) => {
// //     for (const key of keys) {
// //         const value = source?.[key] ?? source?.settings?.[key];
// //         if (value !== undefined && value !== null && value !== '') return value;
// //     }
// //     return undefined;
// // };

// // const asFlag = (value: unknown): boolean | null => {
// //     if (typeof value === 'boolean') return value;
// //     if (typeof value === 'number') return value === 1;
// //     if (typeof value === 'string') {
// //         const normalized = value.trim().toLowerCase();
// //         if (['true', '1', 'yes', 'enabled', 'on'].includes(normalized)) return true;
// //         if (['false', '0', 'no', 'disabled', 'off'].includes(normalized)) return false;
// //     }
// //     return null;
// // };

// // const formatFlag = (value: boolean | null) => (value === null ? '—' : value ? 'Yes' : 'No');

// // const withUserSettings = (user: any, settings?: any) => {
// //     const source = settings ? { ...user, ...settings } : user;
// //     return {
// //         ...user,
// //         fileSize: firstDefined(source, ['fileSize', 'file_size']),
// //         sendToOutsideDomain: firstDefined(source, ['sendToOutsideDomain', 'sentOutside', 'sendOutside']),
// //         receiveFromOutsideDomain: firstDefined(source, ['receiveFromOutsideDomain', 'receiveOutside', 'receivedOutside']),
// //         aiFeatures: firstDefined(source, ['aiFeatures', 'enableAiFeatures', 'aiFeaturesEnabled']),
// //     };
// // };

// // const isTruthyFlag = (value: unknown) =>
// //     value === true || value === 1 || value === 'true' || value === '1';

// // /** The organization founder must not be removable from their own org admin list. */
// // const isOrgCreatorEntry = (
// //     user: any,
// //     current: { id?: string | null; email?: string | null },
// // ) => {
// //     if (!user) return false;
// //     if (
// //         isTruthyFlag(user.isOrgCreator)
// //         || isTruthyFlag(user.isCreator)
// //         || isTruthyFlag(user.orgCreator)
// //         || isTruthyFlag(user.isOwner)
// //         || isTruthyFlag(user.isPrimaryAdmin)
// //         || isTruthyFlag(user.isOrganizationCreator)
// //     ) {
// //         return true;
// //     }
// //     const markedRole = String(user.orgRole ?? user.membershipRole ?? '').toLowerCase();
// //     if (markedRole === 'owner' || markedRole === 'creator') return true;

// //     const rowId = user.id ?? user.userId ?? user._id;
// //     const rowEmail = String(user.email ?? '').trim().toLowerCase();
// //     const currentId = String(current.id ?? '').trim();
// //     const currentEmail = String(current.email ?? '').trim().toLowerCase();
// //     if (currentId && rowId != null && String(rowId) === currentId) return true;
// //     if (currentEmail && rowEmail && rowEmail === currentEmail) return true;
// //     return false;
// // };

// // const userSettingsArePresent = (user: any) =>
// //     user?.fileSize !== undefined
// //     && user?.sendToOutsideDomain !== undefined
// //     && user?.receiveFromOutsideDomain !== undefined
// //     && user?.aiFeatures !== undefined;

// // const PAGE_SIZE_OPTIONS: SingleOption[] = [
// //     // { label: "2", value: "2" },
// //     { label: "10", value: "10" },
// //     { label: "25", value: "25" },
// //     { label: "50", value: "50" },
// //     { label: "100", value: "100" },
// // ];

// // const AdminDashboard = () => {
// //     const cssLoaded = usePageStylesheet([pageStyles.agGridCss, pageStyles.agGridCustomCss, pageStyles.agGridThemeAlpineCss]);
// //     const navigate = useNavigate();
// //     const { isMobile } = useScreen();
// //     const [rowData, setRowData] = useState<any[]>([]);
// //     const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0].value);
// //     const [currentPage, setCurrentPage] = useState(1);
// //     const [totalRows, setTotalRows] = useState(0);
// //     const [searchText, setSearchText] = useState('');
// //     const [goToPage, setGoToPage] = useState('');
// //     const [isLoading, setIsLoading] = useState(false);
// //     const [addOpen, setAddOpen] = useState(false);
// //     const [csvOpen, setCsvOpen] = useState(false);
// //     const gridRef = useRef<AgGridReact>(null);
// //     const usersRequestRef = useRef(0);
// //     const { openModal } = useAdminUI();
// //     const { setSettingPayLoad, setAdminBoxTitle, adminBasePath, isOrgPanel } = useAdmin();
// //     const { token } = useAuth();
// //     const sessionUser = token ? decodeJwt(token) : null;
// //     const currentUser = {
// //         id: sessionUser?.id || localStorage.getItem('id'),
// //         email: sessionUser?.email || localStorage.getItem('email'),
// //     };

// //     const pageSizeNum = Number(pageSize) || 10;
// //     const totalPages = Math.max(1, Math.ceil(totalRows / pageSizeNum) || 1);

// //     const fetchUsers = useCallback(async (page: number, limit: number) => {
// //         const requestId = ++usersRequestRef.current;
// //         setIsLoading(true);
// //         try {
// //             const response = await adminGetUserList({ page, limit });
// //             const users = Array.isArray(response?.data) ? response.data : [];
// //             const total = Number(response?.total ?? response?.totalCount ?? users.length) || 0;
// //             const normalized = users.map((user: any) => withUserSettings(user));
// //             const withSettings = await Promise.all(normalized.map(async (user: any) => {
// //                 if (userSettingsArePresent(user) || !user?.id) return user;
// //                 const settingsResponse = await getAdminSettings({
// //                     isAdmin: false,
// //                     userId: user.id,
// //                     role: 'user',
// //                 });
// //                 if (settingsResponse?.statusCode !== 200) return user;
// //                 return withUserSettings(user, settingsResponse.data);
// //             }));

// //             if (requestId !== usersRequestRef.current) return;

// //             setRowData(withSettings);
// //             setTotalRows(total);

// //             // If current page is past the last page after a size/delete change, clamp it
// //             const maxPage = Math.max(1, Math.ceil(total / limit) || 1);
// //             if (page > maxPage) {
// //                 setCurrentPage(maxPage);
// //             }
// //         } catch (err) {
// //             if (requestId !== usersRequestRef.current) return;
// //             console.error('Failed to load users', err);
// //             setRowData([]);
// //             setTotalRows(0);
// //         } finally {
// //             if (requestId === usersRequestRef.current) {
// //                 setIsLoading(false);
// //             }
// //         }
// //     }, []);

// //     useEffect(() => {
// //         fetchUsers(currentPage, pageSizeNum);
// //     }, [currentPage, pageSizeNum, fetchUsers]);

// //     useEffect(() => {
// //         if (!isOrgPanel) return undefined;
// //         const refresh = () => fetchUsers(currentPage, pageSizeNum);
// //         window.addEventListener('org-admin-users-changed', refresh);
// //         return () => window.removeEventListener('org-admin-users-changed', refresh);
// //     }, [isOrgPanel, fetchUsers, currentPage, pageSizeNum]);

// //     const colDefs = [
// //         {
// //             headerName: 'No.',
// //             sortable: false,
// //             minWidth: 67,
// //             maxWidth: 67,
// //             flex: 0,
// //             getQuickFilterText: () => '',
// //             valueGetter: (params: any) => {
// //                 const sourceIndex = params.node?.sourceRowIndex;
// //                 const index =
// //                     typeof sourceIndex === 'number' && sourceIndex >= 0
// //                         ? sourceIndex
// //                         : (params.node?.rowIndex ?? 0);
// //                 return (currentPage - 1) * pageSizeNum + index + 1;
// //             },
// //         },
// //         {
// //             headerName: 'User',
// //             flex: 2,
// //             sortable: false,
// //             minWidth: 340,
// //             cellRenderer: UserCell,
// //             getQuickFilterText: (params: any) => {
// //                 const name = params.data?.name ?? '';
// //                 const email = params.data?.email ?? '';
// //                 return `${name} ${email}`;
// //             },
// //         },
// //         {
// //             minWidth: 150,
// //             flex: 1,
// //             headerName: 'Domain',
// //             field: 'domain',
// //             sortable: true
// //         },
// //         {
// //             headerName: 'Size (MB)',
// //             field: 'size',
// //             sortable: true,
// //             minWidth: 100,
// //             flex: 1,
// //         },
// //         {
// //             headerName: 'Allowed file size',
// //             sortable: true,
// //             minWidth: 160,
// //             flex: 1,
// //             valueGetter: (params: any) => {
// //                 const value = params.data?.fileSize;
// //                 if (value === undefined || value === null || value === '') return null;
// //                 const size = Number(value);
// //                 return Number.isNaN(size) ? null : size;
// //             },
// //             valueFormatter: (params: any) =>
// //                 params.value === null || params.value === undefined ? '—' : `${params.value} MB`,
// //         },
// //         {
// //             headerName: 'Sent outside domain',
// //             sortable: true,
// //             minWidth: 180,
// //             flex: 1,
// //             valueGetter: (params: any) => asFlag(params.data?.sendToOutsideDomain),
// //             valueFormatter: (params: any) => formatFlag(params.value),
// //         },
// //         {
// //             headerName: 'Receive outside domain',
// //             sortable: true,
// //             minWidth: 200,
// //             flex: 1,
// //             valueGetter: (params: any) => asFlag(params.data?.receiveFromOutsideDomain),
// //             valueFormatter: (params: any) => formatFlag(params.value),
// //         },
// //         {
// //             headerName: 'Enable AI-powered features',
// //             sortable: true,
// //             minWidth: 220,
// //             flex: 1,
// //             valueGetter: (params: any) => asFlag(params.data?.aiFeatures),
// //             valueFormatter: (params: any) => formatFlag(params.value),
// //         },
// //         {
// //             headerName: 'Standard hours',
// //             sortable: true,
// //             minWidth: 140,
// //             flex: 1,
// //             valueGetter: (params: any) => {
// //                 if (typeof params.data?.hasStandardHours === 'boolean') {
// //                     return params.data.hasStandardHours;
// //                 }
// //                 return asFlag(params.data?.standardHours?.enabled);
// //             },
// //             valueFormatter: (params: any) => formatFlag(params.value),
// //         },
// //         {
// //             headerName: 'Status',
// //             field: 'status',
// //             sortable: true,
// //             minWidth: 120,
// //             flex: 1,
// //             cellRenderer: StatusCell
// //         },
// //         {
// //             headerName: 'Actions',
// //             sortable: false,
// //             minWidth: 120,
// //             maxWidth: 140,
// //             flex: 0,
// //             pinned: 'right' as const,
// //             lockPinned: true,
// //             cellRenderer: (params: any) => (
// //                 <ActionCell
// //                     id={params.data.id}
// //                     onClickEditUser={handleEditUser}
// //                     onClickDeleteUser={handleDeleteUser}
// //                     onClickLoginAsUser={handleLoginAsUser}
// //                     deleteTooltip={isOrgPanel ? "Remove from organization" : "Delete user"}
// //                     showDelete={!(isOrgPanel && isOrgCreatorEntry(params.data, currentUser))}
// //                 />
// //             )
// //         }
// //     ];

// //     const handleEditUser = async (userId: string) => {
// //         try {
// //             const user = rowData.find((row) => row.id === userId);
// //             const userLabel = (user?.name || user?.email || '').trim();
// //             setSettingPayLoad({
// //                 userId,
// //                 role: "user",
// //                 isAdmin: false
// //             });
// //             setAdminBoxTitle(
// //                 userLabel ? `User Management (${userLabel})` : 'User Management'
// //             );
// //             navigate(`${adminBasePath}/settings`);        
// //         } catch (error) {
// //             console.error('Error fetching user settings:', error);
// //             showError("An error occurred while fetching user settings");
// //         }
// //     };                                              

// //     const handleDeleteUser = (userId: string) => {
// //         const user = rowData.find((row) => row.id === userId);
// //         if (isOrgPanel && isOrgCreatorEntry(user, currentUser)) return;
// //         openModal('deleteConfirmation', {
// //             message: isOrgPanel
// //                 ? 'Are you sure you want to remove this user from the organization?'
// //                 : undefined,
// //             onConfirm: async () => {
// //                 const response = await deleteUser(userId);
// //                 if (response.statusCode === 200) {
// //                     showSuccess(isOrgPanel ? 'User removed from the organization' : 'User deleted successfully');
// //                     // Refetch so page totals stay in sync with the server
// //                     const nextTotal = Math.max(0, totalRows - 1);     
// //                     const maxPage = Math.max(1, Math.ceil(nextTotal / pageSizeNum) || 1);
// //                     if (currentPage > maxPage) {
// //                         setCurrentPage(maxPage);
// //                     } 
// //                     else {
// //                         await fetchUsers(currentPage, pageSizeNum);
// //                     }
// //                 } else {
// //                     showError(response.message || 'Failed to delete user');
// //                     throw new Error(response.message);
// //                 }
// //             }
// //         });
// //     };

// //     const handleLoginAsUser = async (userId: string) => {
// //         const response = await loginAdminAsUser({ userId });
// //         if (response.statusCode === 200) {
// //             const {
// //                 token,
// //                 email,
// //                 username,
// //                 id,
// //                 workspaceType,
// //                 orgName,
// //                 slug,
// //                 onboardingRequired,
// //             } = response.data;

// //             localStorage.setItem('token', token);
// //             localStorage.setItem('email', email);
// //             localStorage.setItem('username', username);
// //             localStorage.setItem('id', id);

// //             // Org workspace — so the user panel header shows organization name
// //             if (workspaceType === 'org' && slug) {
// //                 localStorage.setItem('ms_org_slug', slug);
// //             } else {
// //                 localStorage.removeItem('ms_org_slug');
// //             }
// //             if (workspaceType === 'org' && orgName) {
// //                 localStorage.setItem('ms_org_name', orgName);
// //             } else {
// //                 localStorage.removeItem('ms_org_name');
// //             }
// //             if (onboardingRequired) {
// //                 localStorage.setItem('ms_onboarding_required', 'true');
// //             } else {
// //                 localStorage.removeItem('ms_onboarding_required');
// //             }

// //             window.open('/mail/INBOX', '_blank');
// //         }                   
// //         else {
// //             showError(
// //                 response.message ||
// //                 response.data?.message ||
// //                 "Failed to login as user"
// //             );
// //         }
// //     };

// //     const defaultColDef = {
// //         flex: 1,
// //         sortable: true,
// //         resizable: false,
// //         suppressMovable: true,
// //         unSortIcon: true
// //     };

// //     const goToPrevPage = () => {
// //         setCurrentPage(prev => Math.max(1, prev - 1));
// //     };

// //     const goToNextPage = () => {
// //         setCurrentPage(prev => Math.min(totalPages, prev + 1));
// //     };

// //     const handleGoToPage = () => {
// //         if (!goToPage) return;
// //         const pageNumber = parseInt(goToPage, 10);
// //         if (pageNumber >= 1 && pageNumber <= totalPages) {
// //             setCurrentPage(pageNumber);
// //             setGoToPage('');
// //         }
// //     };

// //     const handleKeyDown = (e: React.KeyboardEvent) => {
// //         if (e.key === 'Enter') {
// //             handleGoToPage();
// //         }
// //     };

// //     const handlePageSizeChange = (value: string | null) => {
// //         if (!value) return;
// //         setPageSize(value);
// //         setCurrentPage(1);
// //     };

// //     const rangeStart = totalRows === 0 ? 0 : (currentPage - 1) * pageSizeNum + 1;
// //     const rangeEnd = Math.min(currentPage * pageSizeNum, totalRows);

// //     const paginationControls = (
// //         <div className="d-flex align-items-center justify-content-between pt-3 admin-pagination-row">
// //             <div className="go-to-sec d-flex align-items-center">
// //                 <div className="form-group m-0 me-2">
// //                     <input
// //                         type="number"
// //                         className="form-control"
// //                         id="goToPageInput"
// //                         placeholder="Page"
// //                         min={1}
// //                         max={totalPages}
// //                         value={goToPage}
// //                         onChange={(e) => setGoToPage(e.target.value)}
// //                         onKeyDown={handleKeyDown}
// //                     />
// //                 </div>
// //                 <button
// //                     id="goToPageBtn"
// //                     className="btn-new"
// //                     onClick={handleGoToPage}
// //                     disabled={!goToPage || parseInt(goToPage, 10) < 1 || parseInt(goToPage, 10) > totalPages || isLoading}
// //                 >
// //                     Go
// //                 </button>
// //             </div>
// //             <div className="pagination-box d-flex align-items-center">
// //                 <div className="d-flex align-items-center pagination-btn-box">
// //                     <button
// //                         className="btn hover-link icon-hover-effect"
// //                         id="prevPage"
// //                         data-bs-title="Previous"
// //                         disabled={currentPage <= 1 || isLoading}
// //                         onClick={goToPrevPage}
// //                     >
// //                         <img className="hover-image" src={chevronLeftIconBig} alt="Previous" />
// //                     </button>
// //                     <button
// //                         className="btn hover-link icon-hover-effect"
// //                         id="nextPage"
// //                         data-bs-title="Next"
// //                         disabled={currentPage >= totalPages || totalPages === 0 || isLoading}
// //                         onClick={goToNextPage}
// //                     >
// //                         <img className="hover-image" src={chevronRightIconBig} alt="Next" />
// //                     </button>
// //                 </div>
// //                 <ul className="pagination-cus">
// //                     <li className="pagination-count">
// //                         <span id="currentPageRange" className="email-count">
// //                             {rangeStart} - {rangeEnd}
// //                         </span>
// //                         <span className="of"> of </span>
// //                         <span id="totalRecordsCount" className="total-email-count">
// //                             {totalRows}
// //                         </span>
// //                     </li>
// //                 </ul>
// //             </div>
// //         </div>
// //     );

// //     if (!cssLoaded) {
// //         return <AppLoader />;
// //     }

// //     return (
// //         <div className={`admin-data-tabl-box ${isMobile ? 'admin-data-tabl-box--mobile' : ''}`}>
// //             <div className="Tool-bar-box d-flex align-items-center justify-content-between mb-3">
// //                 <div className="top-search">
// //                     <div className="input-icon-add">
// //                         <div className="form-group input-big t-search-group inbox-more mb-0">
// //                             <img
// //                                 src={searchIcon}
// //                                 alt=""
// //                                 data-bs-toggle="tooltip"
// //                                 data-bs-placement="Left"
// //                                 data-bs-custom-class="custom-tooltip"
// //                                 data-bs-title="Search"
// //                             />
// //                             <input
// //                                 type="search"
// //                                 className="form-control dropdown-toggle navTopSearchDropdown-cm"
// //                                 placeholder="Search..."
// //                                 value={searchText}
// //                                 onChange={(e) => setSearchText(e.target.value)}
// //                             />
// //                         </div>
// //                     </div>
// //                 </div>
// //                 <div className="d-flex align-items-center admin-page-size" style={{ gap: 8 }}>
// //                     {isOrgPanel && (
// //                         <>
// //                             <button
// //                                 type="button"
// //                                 className="btn-new btn-new-bg"
// //                                 style={{ fontSize: "0.82rem" }}
// //                                 onClick={() => setAddOpen(true)}
// //                             >
// //                                 Add User
// //                             </button>
// //                             <button
// //                                 type="button"
// //                                 className="btn-new"
// //                                 style={{ fontSize: "0.82rem", background: "#f0f9ff", color: "#0369a1", borderColor: "#bae6fd" }}
// //                                 onClick={() => setCsvOpen(true)}
// //                             >
// //                                 Import Users
// //                             </button>
// //                         </>
// //                     )}
// //                     <div className="form-group m-0">
// //                         <div className="input-control" style={{ width: "68px" }}>
// //                             <Select2Wrapper
// //                                 value={pageSize}
// //                                 onChange={handlePageSizeChange}
// //                                 options={PAGE_SIZE_OPTIONS}
// //                                 placeholder="Select one"
// //                                 isMulti={false}
// //                             />
// //                         </div>
// //                     </div>
// //                 </div>
// //             </div>

// //             {!isLoading && rowData.length === 0 ? (
// //                 <div className="admin-data-grid-empty text-center py-5">
// //                     No users found
// //                 </div>
// //             ) : (
// //                 <>
// //                     <div
// //                         className="ag-theme-alpine admin-data-grid"
// //                         style={{ width: '100%', height: isMobile ? 'calc(100dvh - 220px)' : '500px' }}
// //                     >
// //                         <AgGridReact
// //                             ref={gridRef}
// //                             theme="legacy"
// //                             rowData={rowData}
// //                             columnDefs={colDefs}
// //                             defaultColDef={defaultColDef}
// //                             pagination={false}
// //                             headerHeight={26}
// //                             rowHeight={42}
// //                             quickFilterText={searchText}
// //                             suppressNoRowsOverlay={isLoading}
// //                             onGridReady={() => {
// //                                 const viewport: any = document.querySelector('.ag-center-cols-viewport');
// //                                 if (viewport) {
// //                                     viewport.style.height = '100%';
// //                                     viewport.style.width = '100%';
// //                                 }
// //                             }}
// //                         />
// //                     </div>
// //                     {paginationControls}
// //                 </>
// //             )}
// //             {isOrgPanel && (
// //                 <>
// //                     <AddUserModal
// //                         isOpen={addOpen}
// //                         onClose={() => setAddOpen(false)}
// //                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
// //                     />
// //                     <CsvImportModal
// //                         isOpen={csvOpen}
// //                         onClose={() => setCsvOpen(false)}
// //                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
// //                     />
// //                 </>
// //             )}
// //         </div>
// //     );
// // }

// // export default AdminDashboard;



// import ActionCell from '@components/ui/AdminDashboard/ActionCell';
// import StatusCell from "@components/ui/AdminDashboard/StatusCell";
// import UserCell from '@components/ui/AdminDashboard/UserCell';
// import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import { decodeJwt, useAuth } from "@context/AuthContext";
// import { useAdmin } from "@context/AdminDataContext";
// import { useAdminUI } from "@context/AdminUIContext";
// import { useScreen } from "@context/ScreenContext";
// import AppLoader from '@components/layout/AppLoader';
// import AdminPagination from './AdminPagination';
// import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
// import searchIcon from "@images/search-icon.svg";
// import { adminGetUserList, deleteUser, getAdminSettings, loginAdminAsUser } from '@services/adminService/adminService';
// import { AddUserModal, CsvImportModal } from '@features/orgAdmin/OrgAdminPanel';
// import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
// import { AgGridReact } from 'ag-grid-react';
// import { useCallback, useEffect, useRef, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { openUserSessionInNewTab, userStorage } from '@utils/userStorage';


// ModuleRegistry.registerModules([AllCommunityModule]);

// const firstDefined = (source: any, keys: string[]) => {
//     for (const key of keys) {
//         const value = source?.[key] ?? source?.settings?.[key];
//         if (value !== undefined && value !== null && value !== '') return value;
//     }
//     return undefined;
// };

// const asFlag = (value: unknown): boolean | null => {
//     if (typeof value === 'boolean') return value;
//     if (typeof value === 'number') return value === 1;
//     if (typeof value === 'string') {
//         const normalized = value.trim().toLowerCase();
//         if (['true', '1', 'yes', 'enabled', 'on'].includes(normalized)) return true;
//         if (['false', '0', 'no', 'disabled', 'off'].includes(normalized)) return false;
//     }
//     return null;
// };

// const formatFlag = (value: boolean | null) => (value === null ? '—' : value ? 'Yes' : 'No');

// const withUserSettings = (user: any, settings?: any) => {
//     const source = settings ? { ...user, ...settings } : user;
//     return {
//         ...user,
//         fileSize: firstDefined(source, ['fileSize', 'file_size']),
//         sendToOutsideDomain: firstDefined(source, ['sendToOutsideDomain', 'sentOutside', 'sendOutside']),
//         receiveFromOutsideDomain: firstDefined(source, ['receiveFromOutsideDomain', 'receiveOutside', 'receivedOutside']),
//         aiFeatures: firstDefined(source, ['aiFeatures', 'enableAiFeatures', 'aiFeaturesEnabled']),
//     };
// };

// const isTruthyFlag = (value: unknown) =>
//     value === true || value === 1 || value === 'true' || value === '1';

// /** The organization founder must not be removable from their own org admin list. */
// const isOrgCreatorEntry = (
//     user: any,
//     current: { id?: string | null; email?: string | null },
// ) => {
//     if (!user) return false;
//     if (
//         isTruthyFlag(user.isOrgCreator)
//         || isTruthyFlag(user.isCreator)
//         || isTruthyFlag(user.orgCreator)
//         || isTruthyFlag(user.isOwner)
//         || isTruthyFlag(user.isPrimaryAdmin)
//         || isTruthyFlag(user.isOrganizationCreator)
//     ) {
//         return true;
//     }
//     const markedRole = String(user.orgRole ?? user.membershipRole ?? '').toLowerCase();
//     if (markedRole === 'owner' || markedRole === 'creator') return true;

//     const rowId = user.id ?? user.userId ?? user._id;
//     const rowEmail = String(user.email ?? '').trim().toLowerCase();
//     const currentId = String(current.id ?? '').trim();
//     const currentEmail = String(current.email ?? '').trim().toLowerCase();
//     if (currentId && rowId != null && String(rowId) === currentId) return true;
//     if (currentEmail && rowEmail && rowEmail === currentEmail) return true;
//     return false;
// };

// const userSettingsArePresent = (user: any) =>
//     user?.fileSize !== undefined
//     && user?.sendToOutsideDomain !== undefined
//     && user?.receiveFromOutsideDomain !== undefined
//     && user?.aiFeatures !== undefined;

// const PAGE_SIZE_OPTIONS: SingleOption[] = [
//     // { label: "2", value: "2" },
//     { label: "10", value: "10" },
//     { label: "25", value: "25" },
//     { label: "50", value: "50" },
//     { label: "100", value: "100" },
// ];

// const AdminDashboard = () => {
//     const cssLoaded = usePageStylesheet([pageStyles.agGridCss, pageStyles.agGridCustomCss, pageStyles.agGridThemeAlpineCss]);
//     const navigate = useNavigate();
//     const { isMobile } = useScreen();
//     const [rowData, setRowData] = useState<any[]>([]);
//     const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0].value);
//     const [currentPage, setCurrentPage] = useState(1);
//     const [totalRows, setTotalRows] = useState(0);
//     const [searchText, setSearchText] = useState('');
//     const [isLoading, setIsLoading] = useState(false);
//     const [addOpen, setAddOpen] = useState(false);
//     const [csvOpen, setCsvOpen] = useState(false);
//     const gridRef = useRef<AgGridReact>(null);
//     const usersRequestRef = useRef(0);
//     const { openModal } = useAdminUI();
//     const { setSettingPayLoad, setAdminBoxTitle, adminBasePath, isOrgPanel } = useAdmin();
//     const { token } = useAuth();
//     const sessionUser = token ? decodeJwt(token) : null;
//     const currentUser = {
//         id: sessionUser?.id || userStorage.getItem('id'),
//         email: sessionUser?.email || userStorage.getItem('email'),
//     };

//     const pageSizeNum = Number(pageSize) || 10;
//     const totalPages = Math.max(1, Math.ceil(totalRows / pageSizeNum) || 1);

//     const fetchUsers = useCallback(async (page: number, limit: number) => {
//         const requestId = ++usersRequestRef.current;
//         setIsLoading(true);
//         try {
//             const response = await adminGetUserList({ page, limit });
//             const users = Array.isArray(response?.data) ? response.data : [];
//             const total = Number(response?.total ?? response?.totalCount ?? users.length) || 0;
//             const normalized = users.map((user: any) => withUserSettings(user));
//             const withSettings = await Promise.all(normalized.map(async (user: any) => {
//                 if (userSettingsArePresent(user) || !user?.id) return user;
//                 const settingsResponse = await getAdminSettings({
//                     isAdmin: false,
//                     userId: user.id,
//                     role: 'user',
//                 });
//                 if (settingsResponse?.statusCode !== 200) return user;
//                 return withUserSettings(user, settingsResponse.data);
//             }));

//             if (requestId !== usersRequestRef.current) return;

//             setRowData(withSettings);
//             setTotalRows(total);

//             // If current page is past the last page after a size/delete change, clamp it
//             const maxPage = Math.max(1, Math.ceil(total / limit) || 1);
//             if (page > maxPage) {
//                 setCurrentPage(maxPage);
//             }
//         } catch (err) {
//             if (requestId !== usersRequestRef.current) return;
//             console.error('Failed to load users', err);
//             setRowData([]);
//             setTotalRows(0);
//         } finally {
//             if (requestId === usersRequestRef.current) {
//                 setIsLoading(false);
//             }
//         }
//     }, []);

//     useEffect(() => {
//         fetchUsers(currentPage, pageSizeNum);
//     }, [currentPage, pageSizeNum, fetchUsers]);

//     useEffect(() => {
//         if (!isOrgPanel) return undefined;
//         const refresh = () => fetchUsers(currentPage, pageSizeNum);
//         window.addEventListener('org-admin-users-changed', refresh);
//         return () => window.removeEventListener('org-admin-users-changed', refresh);
//     }, [isOrgPanel, fetchUsers, currentPage, pageSizeNum]);

//     const colDefs = [
//         {
//             headerName: 'No.',
//             sortable: false,
//             minWidth: 67,
//             maxWidth: 67,
//             flex: 0,
//             getQuickFilterText: () => '',
//             valueGetter: (params: any) => {
//                 const sourceIndex = params.node?.sourceRowIndex;
//                 const index =
//                     typeof sourceIndex === 'number' && sourceIndex >= 0
//                         ? sourceIndex
//                         : (params.node?.rowIndex ?? 0);
//                 return (currentPage - 1) * pageSizeNum + index + 1;
//             },
//         },
//         {
//             headerName: 'User',
//             flex: 2,
//             sortable: false,
//             minWidth: 340,
//             cellRenderer: UserCell,
//             getQuickFilterText: (params: any) => {
//                 const name = params.data?.name ?? '';
//                 const email = params.data?.email ?? '';
//                 return `${name} ${email}`;
//             },
//         },
//         {
//             minWidth: 150,
//             flex: 1,
//             headerName: 'Domain',
//             field: 'domain',
//             sortable: true
//         },
//         {
//             headerName: 'Size (MB)',
//             field: 'size',
//             sortable: true,
//             minWidth: 100,
//             flex: 1,
//         },
//         {
//             headerName: 'Allowed file size',
//             sortable: true,
//             minWidth: 160,
//             flex: 1,
//             valueGetter: (params: any) => {
//                 const value = params.data?.fileSize;
//                 if (value === undefined || value === null || value === '') return null;
//                 const size = Number(value);
//                 return Number.isNaN(size) ? null : size;
//             },
//             valueFormatter: (params: any) =>
//                 params.value === null || params.value === undefined ? '—' : `${params.value} MB`,
//         },
//         {
//             headerName: 'Sent outside domain',
//             sortable: true,
//             minWidth: 180,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.sendToOutsideDomain),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Receive outside domain',
//             sortable: true,
//             minWidth: 200,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.receiveFromOutsideDomain),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Enable AI-powered features',
//             sortable: true,
//             minWidth: 220,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.aiFeatures),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Standard hours',
//             sortable: true,
//             minWidth: 140,
//             flex: 1,
//             valueGetter: (params: any) => {
//                 if (typeof params.data?.hasStandardHours === 'boolean') {
//                     return params.data.hasStandardHours;
//                 }
//                 return asFlag(params.data?.standardHours?.enabled);
//             },
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Status',
//             field: 'status',
//             sortable: true,
//             minWidth: 120,
//             flex: 1,
//             cellRenderer: StatusCell
//         },
//         {
//             headerName: 'Actions',
//             sortable: false,
//             minWidth: 120,
//             maxWidth: 140,
//             flex: 0,
//             pinned: 'right' as const,
//             lockPinned: true,
//             cellRenderer: (params: any) => (
//                 <ActionCell
//                     id={params.data.id}
//                     onClickEditUser={handleEditUser}
//                     onClickDeleteUser={handleDeleteUser}
//                     onClickLoginAsUser={handleLoginAsUser}
//                     deleteTooltip={isOrgPanel ? "Remove from organization" : "Delete user"}
//                     showDelete={!(isOrgPanel && isOrgCreatorEntry(params.data, currentUser))}
//                 />
//             )
//         }
//     ];

//     const handleEditUser = async (userId: string) => {
//         try {
//             const user = rowData.find((row) => row.id === userId);
//             const userLabel = (user?.name || user?.email || '').trim();
//             setSettingPayLoad({
//                 userId,
//                 role: "user",
//                 isAdmin: false
//             });
//             setAdminBoxTitle(
//                 userLabel ? `User Management (${userLabel})` : 'User Management'
//             );
//             navigate(`${adminBasePath}/settings`);        
//         } catch (error) {
//             console.error('Error fetching user settings:', error);
//             showError("An error occurred while fetching user settings");
//         }
//     };                                              

//     const handleDeleteUser = (userId: string) => {
//         const user = rowData.find((row) => row.id === userId);
//         if (isOrgPanel && isOrgCreatorEntry(user, currentUser)) return;
//         openModal('deleteConfirmation', {
//             message: isOrgPanel
//                 ? 'Are you sure you want to remove this user from the organization?'
//                 : undefined,
//             onConfirm: async () => {
//                 const response = await deleteUser(userId);
//                 if (response.statusCode === 200) {
//                     showSuccess(isOrgPanel ? 'User removed from the organization' : 'User deleted successfully');
//                     // Refetch so page totals stay in sync with the server
//                     const nextTotal = Math.max(0, totalRows - 1);     
//                     const maxPage = Math.max(1, Math.ceil(nextTotal / pageSizeNum) || 1);
//                     if (currentPage > maxPage) {
//                         setCurrentPage(maxPage);
//                     } 
//                     else {
//                         await fetchUsers(currentPage, pageSizeNum);
//                     }
//                 } else {
//                     showError(response.message || 'Failed to delete user');
//                     throw new Error(response.message);
//                 }
//             }
//         });
//     };

//     const handleLoginAsUser = async (userId: string) => {
//         const response = await loginAdminAsUser({ userId });
//         if (response.statusCode === 200) {
//             const {
//                 token,
//                 email,
//                 username,
//                 id,
//                 workspaceType,
//                 orgName,
//                 slug,
//                 onboardingRequired,
//             } = response.data;

//             // The user's session lives only in the new tab. Writing it to this
//             // tab's storage would replace the admin's own session (an org admin
//             // signs in with the same `token` key as any user).
//             const opened = openUserSessionInNewTab(
//                 {
//                     token,
//                     email,
//                     username,
//                     id,
//                     // Org workspace — so the user panel header shows organization name
//                     ms_org_slug: workspaceType === 'org' ? slug : null,
//                     ms_org_name: workspaceType === 'org' ? orgName : null,
//                     ms_onboarding_required: onboardingRequired ? 'true' : null,
//                 },
//                 '/mail/INBOX'
//             );
//             if (!opened) {
//                 showError('Your browser blocked the new tab. Allow pop-ups for this site and try again.');
//             }
//         }
//         else {
//             showError(
//                 response.message ||
//                 response.data?.message ||
//                 "Failed to login as user"
//             );
//         }
//     };

//     const defaultColDef = {
//         flex: 1,
//         sortable: true,
//         resizable: false,
//         suppressMovable: true,
//         unSortIcon: true
//     };

//     const handlePageSizeChange = (value: string | null) => {
//         if (!value) return;
//         setPageSize(value);
//         setCurrentPage(1);
//     };

//     if (!cssLoaded) {
//         return <AppLoader />;
//     }

//     return (
//         <div className={`admin-page user-management-page${isMobile ? ' user-management-mobile' : ''}`}>
//             <section className="admin-page-panel">
//                 <div className="admin-toolbar">
//                     <div className="admin-toolbar-start">
//                         <div className="admin-search">
//                             <img src={searchIcon} alt="" />
//                             <input
//                                 type="search"
//                                 className="form-control admin-input"
//                                 placeholder="Search"
//                                 value={searchText}
//                                 onChange={(e) => setSearchText(e.target.value)}
//                             />
//                         </div>
//                     </div>
//                     <div className="admin-toolbar-end">
//                         {isOrgPanel && (
//                             <>
//                                 <button
//                                     type="button"
//                                     className="btn-new btn-new-bg admin-btn"
//                                     onClick={() => setAddOpen(true)}
//                                 >
//                                     Add User
//                                 </button>
//                                 <button
//                                     type="button"
//                                     className="btn-new admin-btn"
//                                     onClick={() => setCsvOpen(true)}
//                                 >
//                                     Import Users
//                                 </button>
//                             </>
//                         )}
//                         <div className="admin-page-size">
//                             <div className="input-control" style={{ width: '68px' }}>
//                                 <Select2Wrapper
//                                     value={pageSize}
//                                     onChange={handlePageSizeChange}
//                                     options={PAGE_SIZE_OPTIONS}
//                                     placeholder="10"
//                                     isMulti={false}
//                                 />
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 {!isLoading && rowData.length === 0 ? (
//                     <div className="user-management-empty">No users found</div>
//                 ) : (
//                     <>
//                         <div className="ag-theme-alpine user-management-grid">
//                             <AgGridReact
//                                 ref={gridRef}
//                                 theme="legacy"
//                                 rowData={rowData}
//                                 columnDefs={colDefs}
//                                 defaultColDef={defaultColDef}
//                                 pagination={false}
//                                 headerHeight={26}
//                                 rowHeight={42}
//                                 quickFilterText={searchText}
//                                 suppressNoRowsOverlay={isLoading}
//                                 onGridReady={() => {
//                                     const viewport: any = document.querySelector('.ag-center-cols-viewport');
//                                     if (viewport) {
//                                         viewport.style.height = '100%';
//                                         viewport.style.width = '100%';
//                                     }
//                                 }}
//                             />
//                         </div>
//                         <AdminPagination
//                             page={currentPage}
//                             limit={pageSizeNum}
//                             total={totalRows}
//                             totalPages={totalPages}
//                             loading={isLoading}
//                             onPage={setCurrentPage}
//                             ariaLabel="User Management pagination"
//                         />
//                     </>
//                 )}
//             </section>
//             {isOrgPanel && (
//                 <>
//                     <AddUserModal
//                         isOpen={addOpen}
//                         onClose={() => setAddOpen(false)}
//                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
//                     />
//                     <CsvImportModal
//                         isOpen={csvOpen}
//                         onClose={() => setCsvOpen(false)}
//                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
//                     />
//                 </>
//             )}
//         </div>
//     );
// }

// export default AdminDashboard;



// import ActionCell from '@components/ui/AdminDashboard/ActionCell';
// import StatusCell from "@components/ui/AdminDashboard/StatusCell";
// import UserCell from '@components/ui/AdminDashboard/UserCell';
// import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
// import { showError, showSuccess } from '@components/ui/toast/toastNotification';
// import { decodeJwt, useAuth } from "@context/AuthContext";
// import { useAdmin } from "@context/AdminDataContext";
// import { useAdminUI } from "@context/AdminUIContext";
// import { useScreen } from "@context/ScreenContext";
// import AppLoader from '@components/layout/AppLoader';
// import { pageStyles, usePageStylesheet } from '@hooks/usePageStyleSheet';
// import chevronLeftIconBig from "@images/chevron-left-icon-big.svg";
// import chevronRightIconBig from "@images/chevron-right-icon-big.svg";
// import searchIcon from "@images/search-icon.svg";
// import { adminGetUserList, deleteUser, getAdminSettings, loginAdminAsUser } from '@services/adminService/adminService';
// import { AddUserModal, CsvImportModal } from '@features/orgAdmin/OrgAdminPanel';
// import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
// import { AgGridReact } from 'ag-grid-react';
// import { useCallback, useEffect, useRef, useState } from 'react';
// import { useNavigate } from 'react-router-dom';

// ModuleRegistry.registerModules([AllCommunityModule]);

// const firstDefined = (source: any, keys: string[]) => {
//     for (const key of keys) {
//         const value = source?.[key] ?? source?.settings?.[key];
//         if (value !== undefined && value !== null && value !== '') return value;
//     }
//     return undefined;
// };

// const asFlag = (value: unknown): boolean | null => {
//     if (typeof value === 'boolean') return value;
//     if (typeof value === 'number') return value === 1;
//     if (typeof value === 'string') {
//         const normalized = value.trim().toLowerCase();
//         if (['true', '1', 'yes', 'enabled', 'on'].includes(normalized)) return true;
//         if (['false', '0', 'no', 'disabled', 'off'].includes(normalized)) return false;
//     }
//     return null;
// };

// const formatFlag = (value: boolean | null) => (value === null ? '—' : value ? 'Yes' : 'No');

// const withUserSettings = (user: any, settings?: any) => {
//     const source = settings ? { ...user, ...settings } : user;
//     return {
//         ...user,
//         fileSize: firstDefined(source, ['fileSize', 'file_size']),
//         sendToOutsideDomain: firstDefined(source, ['sendToOutsideDomain', 'sentOutside', 'sendOutside']),
//         receiveFromOutsideDomain: firstDefined(source, ['receiveFromOutsideDomain', 'receiveOutside', 'receivedOutside']),
//         aiFeatures: firstDefined(source, ['aiFeatures', 'enableAiFeatures', 'aiFeaturesEnabled']),
//     };
// };

// const isTruthyFlag = (value: unknown) =>
//     value === true || value === 1 || value === 'true' || value === '1';

// /** The organization founder must not be removable from their own org admin list. */
// const isOrgCreatorEntry = (
//     user: any,
//     current: { id?: string | null; email?: string | null },
// ) => {
//     if (!user) return false;
//     if (
//         isTruthyFlag(user.isOrgCreator)
//         || isTruthyFlag(user.isCreator)
//         || isTruthyFlag(user.orgCreator)
//         || isTruthyFlag(user.isOwner)
//         || isTruthyFlag(user.isPrimaryAdmin)
//         || isTruthyFlag(user.isOrganizationCreator)
//     ) {
//         return true;
//     }
//     const markedRole = String(user.orgRole ?? user.membershipRole ?? '').toLowerCase();
//     if (markedRole === 'owner' || markedRole === 'creator') return true;

//     const rowId = user.id ?? user.userId ?? user._id;
//     const rowEmail = String(user.email ?? '').trim().toLowerCase();
//     const currentId = String(current.id ?? '').trim();
//     const currentEmail = String(current.email ?? '').trim().toLowerCase();
//     if (currentId && rowId != null && String(rowId) === currentId) return true;
//     if (currentEmail && rowEmail && rowEmail === currentEmail) return true;
//     return false;
// };

// const userSettingsArePresent = (user: any) =>
//     user?.fileSize !== undefined
//     && user?.sendToOutsideDomain !== undefined
//     && user?.receiveFromOutsideDomain !== undefined
//     && user?.aiFeatures !== undefined;

// const PAGE_SIZE_OPTIONS: SingleOption[] = [
//     // { label: "2", value: "2" },
//     { label: "10", value: "10" },
//     { label: "25", value: "25" },
//     { label: "50", value: "50" },
//     { label: "100", value: "100" },
// ];

// const AdminDashboard = () => {
//     const cssLoaded = usePageStylesheet([pageStyles.agGridCss, pageStyles.agGridCustomCss, pageStyles.agGridThemeAlpineCss]);
//     const navigate = useNavigate();
//     const { isMobile } = useScreen();
//     const [rowData, setRowData] = useState<any[]>([]);
//     const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0].value);
//     const [currentPage, setCurrentPage] = useState(1);
//     const [totalRows, setTotalRows] = useState(0);
//     const [searchText, setSearchText] = useState('');
//     const [goToPage, setGoToPage] = useState('');
//     const [isLoading, setIsLoading] = useState(false);
//     const [addOpen, setAddOpen] = useState(false);
//     const [csvOpen, setCsvOpen] = useState(false);
//     const gridRef = useRef<AgGridReact>(null);
//     const usersRequestRef = useRef(0);
//     const { openModal } = useAdminUI();
//     const { setSettingPayLoad, setAdminBoxTitle, adminBasePath, isOrgPanel } = useAdmin();
//     const { token } = useAuth();
//     const sessionUser = token ? decodeJwt(token) : null;
//     const currentUser = {
//         id: sessionUser?.id || localStorage.getItem('id'),
//         email: sessionUser?.email || localStorage.getItem('email'),
//     };

//     const pageSizeNum = Number(pageSize) || 10;
//     const totalPages = Math.max(1, Math.ceil(totalRows / pageSizeNum) || 1);

//     const fetchUsers = useCallback(async (page: number, limit: number) => {
//         const requestId = ++usersRequestRef.current;
//         setIsLoading(true);
//         try {
//             const response = await adminGetUserList({ page, limit });
//             const users = Array.isArray(response?.data) ? response.data : [];
//             const total = Number(response?.total ?? response?.totalCount ?? users.length) || 0;
//             const normalized = users.map((user: any) => withUserSettings(user));
//             const withSettings = await Promise.all(normalized.map(async (user: any) => {
//                 if (userSettingsArePresent(user) || !user?.id) return user;
//                 const settingsResponse = await getAdminSettings({
//                     isAdmin: false,
//                     userId: user.id,
//                     role: 'user',
//                 });
//                 if (settingsResponse?.statusCode !== 200) return user;
//                 return withUserSettings(user, settingsResponse.data);
//             }));

//             if (requestId !== usersRequestRef.current) return;

//             setRowData(withSettings);
//             setTotalRows(total);

//             // If current page is past the last page after a size/delete change, clamp it
//             const maxPage = Math.max(1, Math.ceil(total / limit) || 1);
//             if (page > maxPage) {
//                 setCurrentPage(maxPage);
//             }
//         } catch (err) {
//             if (requestId !== usersRequestRef.current) return;
//             console.error('Failed to load users', err);
//             setRowData([]);
//             setTotalRows(0);
//         } finally {
//             if (requestId === usersRequestRef.current) {
//                 setIsLoading(false);
//             }
//         }
//     }, []);

//     useEffect(() => {
//         fetchUsers(currentPage, pageSizeNum);
//     }, [currentPage, pageSizeNum, fetchUsers]);

//     useEffect(() => {
//         if (!isOrgPanel) return undefined;
//         const refresh = () => fetchUsers(currentPage, pageSizeNum);
//         window.addEventListener('org-admin-users-changed', refresh);
//         return () => window.removeEventListener('org-admin-users-changed', refresh);
//     }, [isOrgPanel, fetchUsers, currentPage, pageSizeNum]);

//     const colDefs = [
//         {
//             headerName: 'No.',
//             sortable: false,
//             minWidth: 67,
//             maxWidth: 67,
//             flex: 0,
//             getQuickFilterText: () => '',
//             valueGetter: (params: any) => {
//                 const sourceIndex = params.node?.sourceRowIndex;
//                 const index =
//                     typeof sourceIndex === 'number' && sourceIndex >= 0
//                         ? sourceIndex
//                         : (params.node?.rowIndex ?? 0);
//                 return (currentPage - 1) * pageSizeNum + index + 1;
//             },
//         },
//         {
//             headerName: 'User',
//             flex: 2,
//             sortable: false,
//             minWidth: 340,
//             cellRenderer: UserCell,
//             getQuickFilterText: (params: any) => {
//                 const name = params.data?.name ?? '';
//                 const email = params.data?.email ?? '';
//                 return `${name} ${email}`;
//             },
//         },
//         {
//             minWidth: 150,
//             flex: 1,
//             headerName: 'Domain',
//             field: 'domain',
//             sortable: true
//         },
//         {
//             headerName: 'Size (MB)',
//             field: 'size',
//             sortable: true,
//             minWidth: 100,
//             flex: 1,
//         },
//         {
//             headerName: 'Allowed file size',
//             sortable: true,
//             minWidth: 160,
//             flex: 1,
//             valueGetter: (params: any) => {
//                 const value = params.data?.fileSize;
//                 if (value === undefined || value === null || value === '') return null;
//                 const size = Number(value);
//                 return Number.isNaN(size) ? null : size;
//             },
//             valueFormatter: (params: any) =>
//                 params.value === null || params.value === undefined ? '—' : `${params.value} MB`,
//         },
//         {
//             headerName: 'Sent outside domain',
//             sortable: true,
//             minWidth: 180,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.sendToOutsideDomain),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Receive outside domain',
//             sortable: true,
//             minWidth: 200,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.receiveFromOutsideDomain),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Enable AI-powered features',
//             sortable: true,
//             minWidth: 220,
//             flex: 1,
//             valueGetter: (params: any) => asFlag(params.data?.aiFeatures),
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Standard hours',
//             sortable: true,
//             minWidth: 140,
//             flex: 1,
//             valueGetter: (params: any) => {
//                 if (typeof params.data?.hasStandardHours === 'boolean') {
//                     return params.data.hasStandardHours;
//                 }
//                 return asFlag(params.data?.standardHours?.enabled);
//             },
//             valueFormatter: (params: any) => formatFlag(params.value),
//         },
//         {
//             headerName: 'Status',
//             field: 'status',
//             sortable: true,
//             minWidth: 120,
//             flex: 1,
//             cellRenderer: StatusCell
//         },
//         {
//             headerName: 'Actions',
//             sortable: false,
//             minWidth: 120,
//             maxWidth: 140,
//             flex: 0,
//             pinned: 'right' as const,
//             lockPinned: true,
//             cellRenderer: (params: any) => (
//                 <ActionCell
//                     id={params.data.id}
//                     onClickEditUser={handleEditUser}
//                     onClickDeleteUser={handleDeleteUser}
//                     onClickLoginAsUser={handleLoginAsUser}
//                     deleteTooltip={isOrgPanel ? "Remove from organization" : "Delete user"}
//                     showDelete={!(isOrgPanel && isOrgCreatorEntry(params.data, currentUser))}
//                 />
//             )
//         }
//     ];

//     const handleEditUser = async (userId: string) => {
//         try {
//             const user = rowData.find((row) => row.id === userId);
//             const userLabel = (user?.name || user?.email || '').trim();
//             setSettingPayLoad({
//                 userId,
//                 role: "user",
//                 isAdmin: false
//             });
//             setAdminBoxTitle(
//                 userLabel ? `User Management (${userLabel})` : 'User Management'
//             );
//             navigate(`${adminBasePath}/settings`);        
//         } catch (error) {
//             console.error('Error fetching user settings:', error);
//             showError("An error occurred while fetching user settings");
//         }
//     };                                              

//     const handleDeleteUser = (userId: string) => {
//         const user = rowData.find((row) => row.id === userId);
//         if (isOrgPanel && isOrgCreatorEntry(user, currentUser)) return;
//         openModal('deleteConfirmation', {
//             message: isOrgPanel
//                 ? 'Are you sure you want to remove this user from the organization?'
//                 : undefined,
//             onConfirm: async () => {
//                 const response = await deleteUser(userId);
//                 if (response.statusCode === 200) {
//                     showSuccess(isOrgPanel ? 'User removed from the organization' : 'User deleted successfully');
//                     // Refetch so page totals stay in sync with the server
//                     const nextTotal = Math.max(0, totalRows - 1);     
//                     const maxPage = Math.max(1, Math.ceil(nextTotal / pageSizeNum) || 1);
//                     if (currentPage > maxPage) {
//                         setCurrentPage(maxPage);
//                     } 
//                     else {
//                         await fetchUsers(currentPage, pageSizeNum);
//                     }
//                 } else {
//                     showError(response.message || 'Failed to delete user');
//                     throw new Error(response.message);
//                 }
//             }
//         });
//     };

//     const handleLoginAsUser = async (userId: string) => {
//         const response = await loginAdminAsUser({ userId });
//         if (response.statusCode === 200) {
//             const {
//                 token,
//                 email,
//                 username,
//                 id,
//                 workspaceType,
//                 orgName,
//                 slug,
//                 onboardingRequired,
//             } = response.data;

//             localStorage.setItem('token', token);
//             localStorage.setItem('email', email);
//             localStorage.setItem('username', username);
//             localStorage.setItem('id', id);

//             // Org workspace — so the user panel header shows organization name
//             if (workspaceType === 'org' && slug) {
//                 localStorage.setItem('ms_org_slug', slug);
//             } else {
//                 localStorage.removeItem('ms_org_slug');
//             }
//             if (workspaceType === 'org' && orgName) {
//                 localStorage.setItem('ms_org_name', orgName);
//             } else {
//                 localStorage.removeItem('ms_org_name');
//             }
//             if (onboardingRequired) {
//                 localStorage.setItem('ms_onboarding_required', 'true');
//             } else {
//                 localStorage.removeItem('ms_onboarding_required');
//             }

//             window.open('/mail/INBOX', '_blank');
//         }                   
//         else {
//             showError(
//                 response.message ||
//                 response.data?.message ||
//                 "Failed to login as user"
//             );
//         }
//     };

//     const defaultColDef = {
//         flex: 1,
//         sortable: true,
//         resizable: false,
//         suppressMovable: true,
//         unSortIcon: true
//     };

//     const goToPrevPage = () => {
//         setCurrentPage(prev => Math.max(1, prev - 1));
//     };

//     const goToNextPage = () => {
//         setCurrentPage(prev => Math.min(totalPages, prev + 1));
//     };

//     const handleGoToPage = () => {
//         if (!goToPage) return;
//         const pageNumber = parseInt(goToPage, 10);
//         if (pageNumber >= 1 && pageNumber <= totalPages) {
//             setCurrentPage(pageNumber);
//             setGoToPage('');
//         }
//     };

//     const handleKeyDown = (e: React.KeyboardEvent) => {
//         if (e.key === 'Enter') {
//             handleGoToPage();
//         }
//     };

//     const handlePageSizeChange = (value: string | null) => {
//         if (!value) return;
//         setPageSize(value);
//         setCurrentPage(1);
//     };

//     const rangeStart = totalRows === 0 ? 0 : (currentPage - 1) * pageSizeNum + 1;
//     const rangeEnd = Math.min(currentPage * pageSizeNum, totalRows);

//     const paginationControls = (
//         <div className="d-flex align-items-center justify-content-between pt-3 admin-pagination-row">
//             <div className="go-to-sec d-flex align-items-center">
//                 <div className="form-group m-0 me-2">
//                     <input
//                         type="number"
//                         className="form-control"
//                         id="goToPageInput"
//                         placeholder="Page"
//                         min={1}
//                         max={totalPages}
//                         value={goToPage}
//                         onChange={(e) => setGoToPage(e.target.value)}
//                         onKeyDown={handleKeyDown}
//                     />
//                 </div>
//                 <button
//                     id="goToPageBtn"
//                     className="btn-new"
//                     onClick={handleGoToPage}
//                     disabled={!goToPage || parseInt(goToPage, 10) < 1 || parseInt(goToPage, 10) > totalPages || isLoading}
//                 >
//                     Go
//                 </button>
//             </div>
//             <div className="pagination-box d-flex align-items-center">
//                 <div className="d-flex align-items-center pagination-btn-box">
//                     <button
//                         className="btn hover-link icon-hover-effect"
//                         id="prevPage"
//                         data-bs-title="Previous"
//                         disabled={currentPage <= 1 || isLoading}
//                         onClick={goToPrevPage}
//                     >
//                         <img className="hover-image" src={chevronLeftIconBig} alt="Previous" />
//                     </button>
//                     <button
//                         className="btn hover-link icon-hover-effect"
//                         id="nextPage"
//                         data-bs-title="Next"
//                         disabled={currentPage >= totalPages || totalPages === 0 || isLoading}
//                         onClick={goToNextPage}
//                     >
//                         <img className="hover-image" src={chevronRightIconBig} alt="Next" />
//                     </button>
//                 </div>
//                 <ul className="pagination-cus">
//                     <li className="pagination-count">
//                         <span id="currentPageRange" className="email-count">
//                             {rangeStart} - {rangeEnd}
//                         </span>
//                         <span className="of"> of </span>
//                         <span id="totalRecordsCount" className="total-email-count">
//                             {totalRows}
//                         </span>
//                     </li>
//                 </ul>
//             </div>
//         </div>
//     );

//     if (!cssLoaded) {
//         return <AppLoader />;
//     }

//     return (
//         <div className={`admin-data-tabl-box ${isMobile ? 'admin-data-tabl-box--mobile' : ''}`}>
//             <div className="Tool-bar-box d-flex align-items-center justify-content-between mb-3">
//                 <div className="top-search">
//                     <div className="input-icon-add">
//                         <div className="form-group input-big t-search-group inbox-more mb-0">
//                             <img
//                                 src={searchIcon}
//                                 alt=""
//                                 data-bs-toggle="tooltip"
//                                 data-bs-placement="Left"
//                                 data-bs-custom-class="custom-tooltip"
//                                 data-bs-title="Search"
//                             />
//                             <input
//                                 type="search"
//                                 className="form-control dropdown-toggle navTopSearchDropdown-cm"
//                                 placeholder="Search..."
//                                 value={searchText}
//                                 onChange={(e) => setSearchText(e.target.value)}
//                             />
//                         </div>
//                     </div>
//                 </div>
//                 <div className="d-flex align-items-center admin-page-size" style={{ gap: 8 }}>
//                     {isOrgPanel && (
//                         <>
//                             <button
//                                 type="button"
//                                 className="btn-new btn-new-bg"
//                                 style={{ fontSize: "0.82rem" }}
//                                 onClick={() => setAddOpen(true)}
//                             >
//                                 Add User
//                             </button>
//                             <button
//                                 type="button"
//                                 className="btn-new"
//                                 style={{ fontSize: "0.82rem", background: "#f0f9ff", color: "#0369a1", borderColor: "#bae6fd" }}
//                                 onClick={() => setCsvOpen(true)}
//                             >
//                                 Import Users
//                             </button>
//                         </>
//                     )}
//                     <div className="form-group m-0">
//                         <div className="input-control" style={{ width: "68px" }}>
//                             <Select2Wrapper
//                                 value={pageSize}
//                                 onChange={handlePageSizeChange}
//                                 options={PAGE_SIZE_OPTIONS}
//                                 placeholder="Select one"
//                                 isMulti={false}
//                             />
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {!isLoading && rowData.length === 0 ? (
//                 <div className="admin-data-grid-empty text-center py-5">
//                     No users found
//                 </div>
//             ) : (
//                 <>
//                     <div
//                         className="ag-theme-alpine admin-data-grid"
//                         style={{ width: '100%', height: isMobile ? 'calc(100dvh - 220px)' : '500px' }}
//                     >
//                         <AgGridReact
//                             ref={gridRef}
//                             theme="legacy"
//                             rowData={rowData}
//                             columnDefs={colDefs}
//                             defaultColDef={defaultColDef}
//                             pagination={false}
//                             headerHeight={26}
//                             rowHeight={42}
//                             quickFilterText={searchText}
//                             suppressNoRowsOverlay={isLoading}
//                             onGridReady={() => {
//                                 const viewport: any = document.querySelector('.ag-center-cols-viewport');
//                                 if (viewport) {
//                                     viewport.style.height = '100%';
//                                     viewport.style.width = '100%';
//                                 }
//                             }}
//                         />
//                     </div>
//                     {paginationControls}
//                 </>
//             )}
//             {isOrgPanel && (
//                 <>
//                     <AddUserModal
//                         isOpen={addOpen}
//                         onClose={() => setAddOpen(false)}
//                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
//                     />
//                     <CsvImportModal
//                         isOpen={csvOpen}
//                         onClose={() => setCsvOpen(false)}
//                         onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
//                     />
//                 </>
//             )}
//         </div>
//     );
// }

// export default AdminDashboard;



import ActionCell from '@components/ui/AdminDashboard/ActionCell';
import StatusCell from "@components/ui/AdminDashboard/StatusCell";
import UserCell from '@components/ui/AdminDashboard/UserCell';
import Select2Wrapper, { type SingleOption } from '@components/ui/form/Select2Wrapper';
import { showError, showSuccess } from '@components/ui/toast/toastNotification';
import { decodeJwt, useAuth } from "@context/AuthContext";
import { useAdmin } from "@context/AdminDataContext";
import { useAdminUI } from "@context/AdminUIContext";
import { useScreen } from "@context/ScreenContext";
import AppLoader from '@components/layout/AppLoader';
import AdminPagination from './AdminPagination';
import searchIcon from "@images/search-icon.svg";
import { adminGetUserList, deleteUser, getAdminSettings, loginAdminAsUser } from '@services/adminService/adminService';
import { AddUserModal, CsvImportModal } from '@features/orgAdmin/OrgAdminPanel';
import SimpleBar from 'simplebar-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openUserSessionInNewTab, userStorage } from '@utils/userStorage';


const firstDefined = (source: any, keys: string[]) => {
    for (const key of keys) {
        const value = source?.[key] ?? source?.settings?.[key];
        if (value !== undefined && value !== null && value !== '') return value;
    }
    return undefined;
};

const asFlag = (value: unknown): boolean | null => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value === 1;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'enabled', 'on'].includes(normalized)) return true;
        if (['false', '0', 'no', 'disabled', 'off'].includes(normalized)) return false;
    }
    return null;
};

const formatFlag = (value: boolean | null) => (value === null ? '—' : value ? 'Yes' : 'No');

const withUserSettings = (user: any, settings?: any) => {
    const source = settings ? { ...user, ...settings } : user;
    return {
        ...user,
        fileSize: firstDefined(source, ['fileSize', 'file_size']),
        sendToOutsideDomain: firstDefined(source, ['sendToOutsideDomain', 'sentOutside', 'sendOutside']),
        receiveFromOutsideDomain: firstDefined(source, ['receiveFromOutsideDomain', 'receiveOutside', 'receivedOutside']),
        aiFeatures: firstDefined(source, ['aiFeatures', 'enableAiFeatures', 'aiFeaturesEnabled']),
    };
};

const isTruthyFlag = (value: unknown) =>
    value === true || value === 1 || value === 'true' || value === '1';

/** The organization founder must not be removable from their own org admin list. */
const isOrgCreatorEntry = (
    user: any,
    current: { id?: string | null; email?: string | null },
) => {
    if (!user) return false;
    if (
        isTruthyFlag(user.isOrgCreator)
        || isTruthyFlag(user.isCreator)
        || isTruthyFlag(user.orgCreator)
        || isTruthyFlag(user.isOwner)
        || isTruthyFlag(user.isPrimaryAdmin)
        || isTruthyFlag(user.isOrganizationCreator)
    ) {
        return true;
    }
    const markedRole = String(user.orgRole ?? user.membershipRole ?? '').toLowerCase();
    if (markedRole === 'owner' || markedRole === 'creator') return true;

    const rowId = user.id ?? user.userId ?? user._id;
    const rowEmail = String(user.email ?? '').trim().toLowerCase();
    const currentId = String(current.id ?? '').trim();
    const currentEmail = String(current.email ?? '').trim().toLowerCase();
    if (currentId && rowId != null && String(rowId) === currentId) return true;
    if (currentEmail && rowEmail && rowEmail === currentEmail) return true;
    return false;
};

const userSettingsArePresent = (user: any) =>
    user?.fileSize !== undefined
    && user?.sendToOutsideDomain !== undefined
    && user?.receiveFromOutsideDomain !== undefined
    && user?.aiFeatures !== undefined;

const PAGE_SIZE_OPTIONS: SingleOption[] = [
    // { label: "2", value: "2" },
    { label: "10", value: "10" },
    { label: "25", value: "25" },
    { label: "50", value: "50" },
    { label: "100", value: "100" },
];

type SortValue = string | number | boolean | null | undefined;
type SortState = { key: string; order: 'asc' | 'desc' } | null;
type UserColumn = { key: string; label: string; value?: (user: any) => SortValue };

const readFileSize = (user: any): number | null => {
    const value = user?.fileSize;
    if (value === undefined || value === null || value === '') return null;
    const size = Number(value);
    return Number.isNaN(size) ? null : size;
};

const readStandardHours = (user: any): boolean | null =>
    typeof user?.hasStandardHours === 'boolean'
        ? user.hasStandardHours
        : asFlag(user?.standardHours?.enabled);

/** Table columns in display order. Only columns with a `value` can be sorted. */
const COLUMNS: UserColumn[] = [
    { key: 'no', label: 'No.' },
    { key: 'user', label: 'User' },
    { key: 'domain', label: 'Domain', value: (user) => user?.domain },
    { key: 'size', label: 'Size (MB)', value: (user) => user?.size },
    { key: 'file-size', label: 'Allowed file size', value: readFileSize },
    { key: 'sent', label: 'Sent outside domain', value: (user) => asFlag(user?.sendToOutsideDomain) },
    { key: 'receive', label: 'Receive outside domain', value: (user) => asFlag(user?.receiveFromOutsideDomain) },
    { key: 'ai', label: 'Enable AI-powered features', value: (user) => asFlag(user?.aiFeatures) },
    { key: 'hours', label: 'Standard hours', value: readStandardHours },
    { key: 'status', label: 'Status', value: (user) => user?.status },
    { key: 'actions', label: ' ' },
];

const compareValues = (a: SortValue, b: SortValue) => {
    const emptyA = a === null || a === undefined;
    const emptyB = b === null || b === undefined;
    if (emptyA || emptyB) return Number(emptyB) - Number(emptyA);
    return a! < b! ? -1 : a! > b! ? 1 : 0;
};

/** Every typed word must appear in one of the row values. */
const matchesSearch = (user: any, search: string) => {
    const text = [
        user?.name,
        user?.email,
        ...COLUMNS.map((column) => column.value?.(user)),
    ]
        .filter((value) => value !== null && value !== undefined)
        .join('\n')
        .toLowerCase();
    return search.toLowerCase().split(' ').filter(Boolean).every((word) => text.includes(word));
};

const AdminDashboard = () => {
    const navigate = useNavigate();
    const { isMobile } = useScreen();
    const [rowData, setRowData] = useState<any[]>([]);
    const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0].value);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalRows, setTotalRows] = useState(0);
    const [searchText, setSearchText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const [csvOpen, setCsvOpen] = useState(false);
    const [sort, setSort] = useState<SortState>(null);
    const usersRequestRef = useRef(0);
    const { openModal } = useAdminUI();
    const { setSettingPayLoad, setAdminBoxTitle, adminBasePath, isOrgPanel } = useAdmin();
    const { token } = useAuth();
    const sessionUser = token ? decodeJwt(token) : null;
    const currentUser = {
        id: sessionUser?.id || userStorage.getItem('id'),
        email: sessionUser?.email || userStorage.getItem('email'),
    };

    const pageSizeNum = Number(pageSize) || 10;
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSizeNum) || 1);

    const fetchUsers = useCallback(async (page: number, limit: number) => {
        const requestId = ++usersRequestRef.current;
        setIsLoading(true);
        try {
            const response = await adminGetUserList({ page, limit });
            const users = Array.isArray(response?.data) ? response.data : [];
            const total = Number(response?.total ?? response?.totalCount ?? users.length) || 0;
            const normalized = users.map((user: any) => withUserSettings(user));
            const withSettings = await Promise.all(normalized.map(async (user: any) => {
                if (userSettingsArePresent(user) || !user?.id) return user;
                const settingsResponse = await getAdminSettings({
                    isAdmin: false,
                    userId: user.id,
                    role: 'user',
                });
                if (settingsResponse?.statusCode !== 200) return user;
                return withUserSettings(user, settingsResponse.data);
            }));

            if (requestId !== usersRequestRef.current) return;

            setRowData(withSettings);
            setTotalRows(total);

            // If current page is past the last page after a size/delete change, clamp it
            const maxPage = Math.max(1, Math.ceil(total / limit) || 1);
            if (page > maxPage) {
                setCurrentPage(maxPage);
            }
        } catch (err) {
            if (requestId !== usersRequestRef.current) return;
            console.error('Failed to load users', err);
            setRowData([]);
            setTotalRows(0);
        } finally {
            if (requestId === usersRequestRef.current) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        fetchUsers(currentPage, pageSizeNum);
    }, [currentPage, pageSizeNum, fetchUsers]);

    useEffect(() => {
        if (!isOrgPanel) return undefined;
        const refresh = () => fetchUsers(currentPage, pageSizeNum);
        window.addEventListener('org-admin-users-changed', refresh);
        return () => window.removeEventListener('org-admin-users-changed', refresh);
    }, [isOrgPanel, fetchUsers, currentPage, pageSizeNum]);

    const handleEditUser = async (userId: string) => {
        try {
            const user = rowData.find((row) => row.id === userId);
            const userLabel = (user?.name || user?.email || '').trim();
            setSettingPayLoad({
                userId,
                role: "user",
                isAdmin: false
            });
            setAdminBoxTitle(
                userLabel ? `User Management (${userLabel})` : 'User Management'
            );
            navigate(`${adminBasePath}/settings`);        
        } catch (error) {
            console.error('Error fetching user settings:', error);
            showError("An error occurred while fetching user settings");
        }
    };                                              

    const handleDeleteUser = (userId: string) => {
        const user = rowData.find((row) => row.id === userId);
        if (isOrgPanel && isOrgCreatorEntry(user, currentUser)) return;
        openModal('deleteConfirmation', {
            message: isOrgPanel
                ? 'Are you sure you want to remove this user from the organization?'
                : undefined,
            onConfirm: async () => {
                const response = await deleteUser(userId);
                if (response.statusCode === 200) {
                    showSuccess(isOrgPanel ? 'User removed from the organization' : 'User deleted successfully');
                    // Refetch so page totals stay in sync with the server
                    const nextTotal = Math.max(0, totalRows - 1);     
                    const maxPage = Math.max(1, Math.ceil(nextTotal / pageSizeNum) || 1);
                    if (currentPage > maxPage) {
                        setCurrentPage(maxPage);
                    } 
                    else {
                        await fetchUsers(currentPage, pageSizeNum);
                    }
                } else {
                    showError(response.message || 'Failed to delete user');
                    throw new Error(response.message);
                }
            }
        });
    };

    const handleLoginAsUser = async (userId: string) => {
        const response = await loginAdminAsUser({ userId });
        if (response.statusCode === 200) {
            const {
                token,
                email,
                username,
                id,
                workspaceType,
                orgName,
                slug,
                onboardingRequired,
            } = response.data;

            // The user's session lives only in the new tab. Writing it to this
            // tab's storage would replace the admin's own session (an org admin
            // signs in with the same `token` key as any user).
            const opened = openUserSessionInNewTab(
                {
                    token,
                    email,
                    username,
                    id,
                    // Org workspace — so the user panel header shows organization name
                    ms_org_slug: workspaceType === 'org' ? slug : null,
                    ms_org_name: workspaceType === 'org' ? orgName : null,
                    ms_onboarding_required: onboardingRequired ? 'true' : null,
                },
                '/mail/INBOX'
            );
            if (!opened) {
                showError('Your browser blocked the new tab. Allow pop-ups for this site and try again.');
            }
        }
        else {
            showError(
                response.message ||
                response.data?.message ||
                "Failed to login as user"
            );
        }
    };

    const handlePageSizeChange = (value: string | null) => {
        if (!value) return;
        setPageSize(value);
        setCurrentPage(1);
    };

    // Click order on a header: ascending, descending, then the original order.
    const toggleSort = (key: string) => {
        setSort((current) => {
            if (current?.key !== key) return { key, order: 'asc' };
            return current.order === 'asc' ? { key, order: 'desc' } : null;
        });
    };

    // The row number stays with its user while searching or sorting.
    const visibleRows = rowData
        .map((user, index) => ({ user, no: (currentPage - 1) * pageSizeNum + index + 1 }))
        .filter(({ user }) => matchesSearch(user, searchText));
    const sortValue = COLUMNS.find((column) => column.key === sort?.key)?.value;
    if (sort && sortValue) {
        const direction = sort.order === 'asc' ? 1 : -1;
        visibleRows.sort((a, b) => direction * compareValues(sortValue(a.user), sortValue(b.user)));
    }

    const renderBody = () => {
        if (isLoading) {
            return Array.from({ length: Math.min(pageSizeNum, 5) }, (_, index) => (
                <tr key={`skeleton-${index}`} className="admin-rule-skeleton-row" aria-hidden="true">
                    {COLUMNS.map((column) => (
                        <td key={column.key}><span className="admin-rule-skeleton" /></td>
                    ))}
                </tr>
            ));
        }
        if (visibleRows.length === 0) {
            return (
                <tr>
                    <td colSpan={COLUMNS.length} className="admin-table-status">
                        <div className="admin-rule-empty">
                            <p>No users found</p>
                        </div>
                    </td>
                </tr>
            );
        }
        return visibleRows.map(({ user, no }) => {
            // UserCell and StatusCell read their data from these props.
            const cellProps = { data: user, value: user.status } as any;
            const fileSize = readFileSize(user);
            return (
                <tr key={user.id}>
                    <td className="admin-table-no">{no}</td>
                    <td className="admin-table-party"><UserCell {...cellProps} /></td>
                    <td title={user.domain}>{user.domain}</td>
                    <td>{user.size}</td>
                    <td>{fileSize === null ? '—' : `${fileSize} MB`}</td>
                    <td>{formatFlag(asFlag(user.sendToOutsideDomain))}</td>
                    <td>{formatFlag(asFlag(user.receiveFromOutsideDomain))}</td>
                    <td>{formatFlag(asFlag(user.aiFeatures))}</td>
                    <td>{formatFlag(readStandardHours(user))}</td>
                    <td><StatusCell {...cellProps} /></td>
                    <td className="admin-rule-actions-cell">
                        <div className="admin-rule-actions">
                            <ActionCell
                                id={user.id}
                                onClickEditUser={handleEditUser}
                                onClickDeleteUser={handleDeleteUser}
                                onClickLoginAsUser={handleLoginAsUser}
                                deleteTooltip={isOrgPanel ? "Remove from organization" : "Delete user"}
                                showDelete={!(isOrgPanel && isOrgCreatorEntry(user, currentUser))}
                            />
                        </div>
                    </td>
                </tr>
            );
        });
    };

    return (
        <div className={`admin-page user-management-page${isMobile ? ' user-management-mobile' : ''}`}>
            <section className="admin-page-panel">
                <div className="admin-toolbar">
                    <div className="admin-toolbar-start">
                        <div className="admin-search">
                            <img src={searchIcon} alt="" />
                            <input
                                type="search"
                                className="form-control admin-input"
                                placeholder="Search"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="admin-toolbar-end">
                        {isOrgPanel && (
                            <>
                                <button
                                    type="button"
                                    className="btn-new btn-new-bg admin-btn"
                                    onClick={() => setAddOpen(true)}
                                >
                                    Add User
                                </button>
                                <button
                                    type="button"
                                    className="btn-new admin-btn"
                                    onClick={() => setCsvOpen(true)}
                                >
                                    Import Users
                                </button>
                            </>
                        )}
                        <div className="admin-page-size">
                            <div className="input-control" style={{ width: '68px' }}>
                                <Select2Wrapper
                                    value={pageSize}
                                    onChange={handlePageSizeChange}
                                    options={PAGE_SIZE_OPTIONS}
                                    placeholder="10"
                                    isMulti={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <SimpleBar className="admin-table-scroll" autoHide={false}>
                    <table className="admin-table admin-users-table">
                        <colgroup>
                            {COLUMNS.map((column) => (
                                <col key={column.key} className={`admin-users-col-${column.key}`} />
                            ))}
                        </colgroup>
                        <thead>
                            <tr>
                                {COLUMNS.map((column) => {
                                    const order = sort?.key === column.key ? sort.order : null;
                                    return (
                                        <th
                                            key={column.key}
                                            aria-sort={order === 'asc' ? 'ascending' : order === 'desc' ? 'descending' : undefined}
                                        >
                                            {column.value ? (
                                                <button
                                                    type="button"
                                                    className={`admin-table-head-label admin-users-sort${order ? ` is-${order}` : ''}`}
                                                    onClick={() => toggleSort(column.key)}
                                                >
                                                    {column.label}
                                                </button>
                                            ) : (
                                                <span className="admin-table-head-label">{column.label}</span>
                                            )}
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody>{renderBody()}</tbody>
                    </table>
                </SimpleBar>

                <AdminPagination
                    page={currentPage}
                    limit={pageSizeNum}
                    total={totalRows}
                    totalPages={totalPages}
                    loading={isLoading}
                    onPage={setCurrentPage}
                    ariaLabel="User Management pagination"
                />
            </section>
            {isOrgPanel && (
                <>
                    <AddUserModal
                        isOpen={addOpen}
                        onClose={() => setAddOpen(false)}
                        onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
                    />
                    <CsvImportModal
                        isOpen={csvOpen}
                        onClose={() => setCsvOpen(false)}
                        onSuccess={() => fetchUsers(currentPage, pageSizeNum)}
                    />
                </>
            )}
        </div>
    );
}

export default AdminDashboard;