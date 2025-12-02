import { ref, get, update } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

let currentUser = null;

/**
 * Account Details পেজ ইনিশিয়ালাইজ করার ফাংশন
 */
export async function initAccount() {
    const section = document.getElementById('accountSection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        return;
    }
    
    // HTML রেন্ডার করা
    if (section.innerHTML.trim() === '') {
        await renderAccountStructure(section);
        setupAccountEvents();
    }
    
    // Data load করা
    await loadAccountData();
}

/**
 * Account পেজের HTML স্ট্রাকচার
 */
async function renderAccountStructure(container) {
    container.innerHTML = `
        <div class="flex flex-col pb-24 bg-gray-50 min-h-screen">
            
            <!-- Header with Back Button -->
            <div class="bg-gradient-to-br from-green-500 to-emerald-600 px-5 py-6 sticky top-0 z-10 shadow-md">
                <div class="flex items-center gap-3 mb-2">
                    <button id="backToProfile" class="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h1 class="text-2xl font-bold text-white">Account Information</h1>
                </div>
                <p class="text-sm text-white/80 ml-13">View and manage your account details</p>
            </div>

            <div class="px-4 py-6 space-y-4">
                
                <!-- Profile Card -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 p-5">
                    <div class="flex items-center gap-4 mb-5">
                        <div class="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center overflow-hidden border-4 border-green-100 shadow-lg">
                            <img id="accountAvatar" src="" alt="Avatar" class="w-full h-full">
                        </div>
                        <div class="flex-1">
                            <h2 id="accountName" class="text-xl font-bold text-gray-800 mb-1">Loading...</h2>
                            <p id="accountEmail" class="text-sm text-gray-500">Loading...</p>
                            <button id="editNameBtn" class="text-xs text-green-600 font-semibold mt-2 hover:underline flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                </svg>
                                Edit Name
                            </button>
                        </div>
                    </div>
                    
                    <!-- Status Badge -->
                    <div class="flex items-center justify-between bg-green-50 rounded-xl p-3 border border-green-200">
                        <div class="flex items-center gap-2">
                            <div class="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                            <span class="text-sm font-semibold text-green-800">Account Status</span>
                        </div>
                        <span class="text-sm font-bold text-green-600">Active</span>
                    </div>
                </div>

                <!-- Account Details -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-3 border-b border-gray-200">
                        <h3 class="font-bold text-gray-800 flex items-center gap-2">
                            <span>📋</span> Account Details
                        </h3>
                    </div>
                    
                    <div class="divide-y divide-gray-100">
                        ${createInfoRow('User ID', 'accountUID', '🆔', true)}
                        ${createInfoRow('Email Address', 'accountEmailFull', '📧', true)}
                        ${createInfoRow('Username', 'accountUsername', '👤', false)}
                        ${createInfoRow('Referral Code', 'accountReferralCode', '🎁', true)}
                        ${createInfoRow('Member Since', 'accountJoinDate', '📅', false)}
                    </div>
                </div>

                <!-- Statistics Card -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-3 border-b border-blue-200">
                        <h3 class="font-bold text-gray-800 flex items-center gap-2">
                            <span>📊</span> Account Statistics
                        </h3>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4 p-5">
                        <div class="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200 text-center">
                            <div class="text-3xl mb-2">💰</div>
                            <p class="text-xs text-green-700 font-medium mb-1">Total Balance</p>
                            <p id="accountBalance" class="text-2xl font-bold text-green-900">0</p>
                            <p class="text-xs text-green-600 mt-1">Re Points</p>
                        </div>
                        
                        <div class="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-200 text-center">
                            <div class="text-3xl mb-2">⛏️</div>
                            <p class="text-xs text-purple-700 font-medium mb-1">Total Earned</p>
                            <p id="accountEarned" class="text-2xl font-bold text-purple-900">0</p>
                            <p class="text-xs text-purple-600 mt-1">Re Points</p>
                        </div>
                        
                        <div class="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200 text-center">
                            <div class="text-3xl mb-2">👥</div>
                            <p class="text-xs text-blue-700 font-medium mb-1">Total Referrals</p>
                            <p id="accountReferrals" class="text-2xl font-bold text-blue-900">0</p>
                            <p class="text-xs text-blue-600 mt-1">Friends</p>
                        </div>
                        
                        <div class="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-200 text-center">
                            <div class="text-3xl mb-2">🎁</div>
                            <p class="text-xs text-orange-700 font-medium mb-1">Referral Earnings</p>
                            <p id="accountReferralEarnings" class="text-2xl font-bold text-orange-900">0</p>
                            <p class="text-xs text-orange-600 mt-1">Re Points</p>
                        </div>
                    </div>
                </div>

                <!-- Security Info -->
                <div class="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-red-50 to-pink-50 px-5 py-3 border-b border-red-200">
                        <h3 class="font-bold text-gray-800 flex items-center gap-2">
                            <span>🔒</span> Security & Privacy
                        </h3>
                    </div>
                    
                    <div class="p-5 space-y-3">
                        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800">Email Verified</p>
                                    <p class="text-xs text-gray-500">Your email is verified and secure</p>
                                </div>
                            </div>
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-green-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                            </svg>
                        </div>
                        
                        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800">Password Protected</p>
                                    <p class="text-xs text-gray-500">Strong password encryption enabled</p>
                                </div>
                            </div>
                            <button id="changePasswordBtn" class="text-xs text-blue-600 font-semibold hover:underline">Change</button>
                        </div>
                    </div>
                </div>

                <!-- Danger Zone -->
                <div class="bg-white rounded-2xl shadow-md border-2 border-red-200 overflow-hidden">
                    <div class="bg-gradient-to-r from-red-50 to-red-100 px-5 py-3 border-b border-red-200">
                        <h3 class="font-bold text-red-800 flex items-center gap-2">
                            <span>⚠️</span> Danger Zone
                        </h3>
                    </div>
                    
                    <div class="p-5">
                        <div class="bg-red-50 border border-red-200 rounded-lg p-4">
                            <h4 class="font-semibold text-red-900 mb-2">Delete Account</h4>
                            <p class="text-xs text-red-700 mb-4">Once you delete your account, there is no going back. Please be certain. All your data including balance will be permanently deleted.</p>
                            <button id="deleteAccountBtn" class="bg-red-600 text-white px-6 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition">
                                Delete My Account
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    `;
}

/**
 * Info Row জেনারেটর
 */
function createInfoRow(label, id, emoji, copyable = false) {
    return `
        <div class="flex items-center justify-between p-4 hover:bg-gray-50 transition">
            <div class="flex items-center gap-3">
                <span class="text-2xl">${emoji}</span>
                <div>
                    <p class="text-xs text-gray-500 mb-0.5">${label}</p>
                    <p id="${id}" class="text-sm font-semibold text-gray-800">Loading...</p>
                </div>
            </div>
            ${copyable ? `
                <button onclick="copyToClipboard('${id}')" class="text-xs text-green-600 font-semibold hover:underline flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Copy
                </button>
            ` : ''}
        </div>
    `;
}

/**
 * Event Listeners Setup
 */
function setupAccountEvents() {
    // Back to Profile Button
    document.getElementById('backToProfile')?.addEventListener('click', () => {
        const profileSection = document.getElementById('profileSection');
        const accountSection = document.getElementById('accountSection');
        
        if (profileSection && accountSection) {
            accountSection.classList.remove('active');
            profileSection.classList.add('active');
        }
    });

    // Edit Name Button
    document.getElementById('editNameBtn')?.addEventListener('click', async () => {
        if (!currentUser) return;
        
        const currentName = currentUser.displayName || '';
        const newName = prompt("Enter your display name:", currentName);
        
        if (newName && newName.trim() !== "") {
            try {
                const { updateProfile } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
                await updateProfile(currentUser, {
                    displayName: newName.trim()
                });
                
                const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
                await update(userRef, {
                    firstName: newName.trim()
                });
                
                await loadAccountData();
                showNotification("✅ Name updated successfully!", "success");
            } catch (error) {
                console.error('Error updating name:', error);
                showNotification("❌ Failed to update name", "error");
            }
        }
    });

    // Change Password Button
    document.getElementById('changePasswordBtn')?.addEventListener('click', () => {
        showNotification("🔒 Password change coming soon!", "success");
    });

    // Delete Account Button
    document.getElementById('deleteAccountBtn')?.addEventListener('click', async () => {
        const confirmation = prompt('⚠️ WARNING! Type "DELETE" to confirm account deletion:');
        
        if (confirmation === 'DELETE') {
            const finalConfirm = confirm('This action cannot be undone. Are you absolutely sure?');
            
            if (finalConfirm) {
                showNotification("🚫 Account deletion feature is disabled for safety", "error");
                // In production, implement proper account deletion flow
            }
        } else if (confirmation !== null) {
            showNotification("❌ Incorrect confirmation text", "error");
        }
    });

    // Global copy function
    window.copyToClipboard = function(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            const text = element.innerText;
            navigator.clipboard.writeText(text).then(() => {
                showNotification(`✅ Copied: ${text}`, "success");
            }).catch(() => {
                showNotification("❌ Failed to copy", "error");
            });
        }
    };
}

/**
 * Load Account Data
 */
async function loadAccountData() {
    if (!currentUser) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        
        // Profile Info
        const displayName = userData.firstName || currentUser.displayName || 'User';
        document.getElementById('accountName').innerText = displayName;
        document.getElementById('accountEmail').innerText = userData.email || currentUser.email;
        document.getElementById('accountAvatar').src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`;
        
        // Account Details
        document.getElementById('accountUID').innerText = currentUser.uid.substring(0, 12) + '...';
        document.getElementById('accountEmailFull').innerText = userData.email || currentUser.email;
        document.getElementById('accountUsername').innerText = userData.username || 'N/A';
        document.getElementById('accountReferralCode').innerText = userData.referralCode || 'Not Generated';
        
        // Join Date
        if (userData.createdAt) {
            const joinDate = new Date(userData.createdAt);
            document.getElementById('accountJoinDate').innerText = joinDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        
        // Statistics
        document.getElementById('accountBalance').innerText = (userData.balance || 0).toFixed(2);
        document.getElementById('accountEarned').innerText = (userData.totalEarned || 0).toFixed(2);
        
        const referrals = userData.referrals || {};
        document.getElementById('accountReferrals').innerText = Object.keys(referrals).length;
        
        const referralEarnings = (userData.referralEarnings || 0) + (userData.referralMiningEarnings || 0);
        document.getElementById('accountReferralEarnings').innerText = referralEarnings.toFixed(2);
        
    } catch (error) {
        console.error('Error loading account data:', error);
        showNotification("❌ Failed to load account data", "error");
    }
}

/**
 * Show Notification
 */
function showNotification(msg, type = 'success') {
    let notif = document.getElementById('notification');
    
    if (!notif) {
        notif = document.createElement('div');
        notif.id = 'notification';
        notif.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%) translateY(-100px);
            background-color: ${type === 'success' ? '#10b981' : '#ef4444'};
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            font-weight: 500;
            font-size: 14px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            z-index: 9999;
            transition: all 0.3s ease;
            opacity: 0;
            max-width: 90%;
        `;
        document.body.appendChild(notif);
    }
    
    notif.innerText = msg;
    notif.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(-50%) translateY(-100px)';
    
    setTimeout(() => {
        notif.style.opacity = '1';
        notif.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    setTimeout(() => {
        notif.style.opacity = '0';
        notif.style.transform = 'translateX(-50%) translateY(-100px)';
    }, 3000);
}