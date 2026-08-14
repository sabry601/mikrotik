// Initial mock data
let users = [];

// DOM Elements
const userTableBody = document.getElementById('userTableBody');
const emptyState = document.getElementById('emptyState');
const totalUsersStat = document.getElementById('totalUsersStat');
const activeUsersStat = document.getElementById('activeUsersStat');
const searchInput = document.getElementById('searchInput');

// Modal Elements
const modalOverlay = document.getElementById('modalOverlay');
const addUserBtn = document.getElementById('addUserBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const userForm = document.getElementById('userForm');
const modalTitle = document.getElementById('modalTitle');

// Form Inputs
const userIdInput = document.getElementById('userId');
const userNameInput = document.getElementById('userName');
const userEmailInput = document.getElementById('userEmail');
const userRoleInput = document.getElementById('userRole');
const userStatusInput = document.getElementById('userStatus');

// State
let editingUserId = null;

// Supabase Configuration
// TODO: Replace with your actual Supabase Project URL and Anon Key
const SUPABASE_URL = 'https://ttbqidwodtxhbcatgafg.supabase.co';
const SUPABASE_ANON_KEY = 'sb_secret_-KTH40ijVoIKywjiGI8kYg_19z_ei7x';

let supabase = null;
try {
    supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
} catch (e) {
    console.error('Supabase initialization failed. Check your API key format.', e);
}

// Initialize app
async function init() {
    setupEventListeners();
    
    if (!supabase || SUPABASE_URL === 'YOUR_SUPABASE_URL') {
        console.warn('Supabase not configured or failed to initialize.');
        renderUsers(users);
        updateStats();
        return;
    }
    
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .order('id', { ascending: false });
            
        if (error) throw error;
        
        if (data) {
            users = data;
        }
    } catch (error) {
        console.error('Error fetching users from Supabase:', error);
        showToast('Failed to load users from database', 'error');
    }
    
    renderUsers(users);
    updateStats();
}

// Render users to table
function renderUsers(usersToRender) {
    userTableBody.innerHTML = '';
    
    if (usersToRender.length === 0) {
        document.querySelector('.users-table').style.display = 'none';
        emptyState.classList.remove('hidden');
        return;
    }
    
    document.querySelector('.users-table').style.display = 'table';
    emptyState.classList.add('hidden');
    
    usersToRender.forEach(user => {
        const tr = document.createElement('tr');
        
        const statusClass = user.status === 'Active' ? 'status-active' : 'status-inactive';
        
        tr.innerHTML = `
            <td>
                <div class="user-cell">
                    <img src="${user.avatar}" alt="${user.name}">
                    <div class="user-cell-info">
                        <span class="user-cell-name">${user.name}</span>
                        <span class="user-cell-email">${user.email}</span>
                    </div>
                </div>
            </td>
            <td>
                <span class="status-badge ${statusClass}">
                    ${user.status}
                </span>
            </td>
            <td>
                <span class="role-text">${user.role}</span>
            </td>
            <td>
                <span class="date-text">${user.lastActive}</span>
            </td>
            <td>
                <div class="actions-cell">
                    <button class="btn-action" onclick="editUser(${user.id})" title="Edit">
                        <i class="fa-regular fa-pen-to-square"></i>
                    </button>
                    <button class="btn-action delete" onclick="deleteUser(${user.id})" title="Delete">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        
        userTableBody.appendChild(tr);
    });
}

// Update statistics
function updateStats() {
    totalUsersStat.textContent = users.length;
    const activeCount = users.filter(u => u.status === 'Active').length;
    activeUsersStat.textContent = activeCount;
}

// Event Listeners
function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredUsers = users.filter(user => 
            user.name.toLowerCase().includes(searchTerm) || 
            user.email.toLowerCase().includes(searchTerm)
        );
        renderUsers(filteredUsers);
    });
    
    // Modal controls
    addUserBtn.addEventListener('click', openAddModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
    });
    
    // Form submission
    userForm.addEventListener('submit', handleFormSubmit);
    
    // Close modal on outside click
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            closeModal();
        }
    });
}

// Modal Functions
function openAddModal() {
    editingUserId = null;
    modalTitle.textContent = 'Add New User';
    userForm.reset();
    userIdInput.value = '';
    modalOverlay.classList.add('active');
}

function openEditModal(user) {
    editingUserId = user.id;
    modalTitle.textContent = 'Edit User';
    
    userIdInput.value = user.id;
    userNameInput.value = user.name;
    userEmailInput.value = user.email;
    userRoleInput.value = user.role;
    userStatusInput.value = user.status;
    
    modalOverlay.classList.add('active');
}

function closeModal() {
    modalOverlay.classList.remove('active');
    setTimeout(() => userForm.reset(), 300); // Reset after animation
}


// CRUD Operations
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const name = userNameInput.value;
    const email = userEmailInput.value;
    const role = userRoleInput.value;
    const status = userStatusInput.value;
    
    if (editingUserId) {
        // Update existing user
        const index = users.findIndex(u => u.id === editingUserId);
        if (index !== -1) {
            const updatedUser = { ...users[index], name, email, role, status };
            
            // Optimistic UI update
            users[index] = updatedUser;
            
            // Save to Supabase
            if (supabase && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
                const { error } = await supabase.from('users').update({ name, email, role, status }).eq('id', editingUserId);
                if (error) {
                    console.error('Error updating user:', error);
                    showToast(`Database Error: ${error.message}`, 'error');
                    // Revert
                    init();
                    return;
                }
            }
            showToast('User updated successfully', 'success');
        }
    } else {
        // Add new user
        const newUser = {
            id: Date.now(),
            name,
            email,
            role,
            status,
            lastActive: 'Just now',
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`
        };
        
        // Optimistic UI update
        users.unshift(newUser);
        
        // Save to Supabase
        if (supabase && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
            const { error } = await supabase.from('users').insert([newUser]);
            if (error) {
                console.error('Error inserting user:', error);
                // Revert
                users.shift();
                showToast(`Database Error: ${error.message}`, 'error');
                return;
            }
        }
        showToast('User added successfully', 'success');
    }
    
    // Re-render
    searchInput.value = '';
    renderUsers(users);
    updateStats();
    closeModal();
}

window.editUser = function(id) {
    const user = users.find(u => u.id === id);
    if (user) {
        openEditModal(user);
    }
}

window.deleteUser = async function(id) {
    if (confirm('Are you sure you want to delete this user?')) {
        // Optimistic UI Update
        users = users.filter(u => u.id !== id);
        
        // Delete from Supabase
        if (supabase && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
            const { error } = await supabase.from('users').delete().eq('id', id);
            if (error) {
                console.error('Error deleting user:', error);
                showToast(`Database Error: ${error.message}`, 'error');
                init(); // Re-fetch
                return;
            }
        }
        
        // Re-render
        if (searchInput.value) {
            const searchTerm = searchInput.value.toLowerCase();
            renderUsers(users.filter(user => 
                user.name.toLowerCase().includes(searchTerm) || 
                user.email.toLowerCase().includes(searchTerm)
            ));
        } else {
            renderUsers(users);
        }
        
        updateStats();
        showToast('User deleted successfully', 'success');
    }
}

// Toast Notifications
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${icon} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Animate out and remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Start the app
init();
