// Firebase imports
import { initializeApp as initFirebase } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { firebaseConfig } from './config.js';

console.log('Starting app initialization...'); // Debug

// Initialize Firebase
const app = initFirebase(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

console.log('Firebase initialized'); // Debug
console.log('Auth object:', auth); // Debug
console.log('Database object:', database); // Debug

// Export globally
window.firebaseAuth = auth;
window.firebaseDB = database;

console.log('Firebase exported to window'); // Debug

// Import other modules dynamically
let initHome, initInvite, initWallet, initProfile;
let modulesLoaded = false;

// Load modules function
async function loadModules() {
    if (modulesLoaded) {
        console.log('Modules already loaded, skipping...'); // Debug
        return true;
    }
    
    try {
        console.log('Loading modules...'); // Debug
        
        const homeModule = await import('./home.js');
        console.log('Home module loaded'); // Debug
        
        const inviteModule = await import('./invite.js');
        console.log('Invite module loaded'); // Debug
        
        const walletModule = await import('./wallet.js');
        console.log('Wallet module loaded'); // Debug
        
        const profileModule = await import('./profile.js');
        console.log('Profile module loaded'); // Debug
        
        initHome = homeModule.initHome;
        initInvite = inviteModule.initInvite;
        initWallet = walletModule.initWallet;
        initProfile = profileModule.initProfile;
        
        modulesLoaded = true;
        console.log('All modules loaded successfully'); // Debug
        return true;
    } catch (error) {
        console.error('Error loading modules:', error);
        console.error('Error name:', error.name); // Debug
        console.error('Error message:', error.message); // Debug
        console.error('Error stack:', error.stack); // Debug
        return false;
    }
}

// Check authentication and load app
onAuthStateChanged(auth, async (user) => {
    console.log('Auth state changed, user:', user ? user.email : 'not logged in'); // Debug
    
    if (!user) {
        // Not logged in, redirect to login
        console.log('No user found, redirecting to login...'); // Debug
        
        // Small delay to ensure proper redirect
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 500);
        return;
    }
    
    // User is logged in, load the app
    console.log('User logged in:', user.email);
    console.log('User UID:', user.uid); // Debug
    
    // Wait a bit to ensure Firebase is fully initialized
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('Firebase should be ready now'); // Debug
    
    // Load modules
    const loaded = await loadModules();
    
    if (loaded) {
        console.log('Initializing app UI...'); // Debug
        // Initialize the app
        initializeAppUI();
    } else {
        console.error('Failed to load modules, showing error screen'); // Debug
        showErrorScreen('Failed to load app modules. Please refresh the page.');
    }
});

function showErrorScreen(message) {
    const loader = document.getElementById('loading');
    if (loader) {
        loader.innerHTML = `
            <div class="flex flex-col items-center justify-center h-screen p-4">
                <div class="text-center max-w-md">
                    <div class="text-red-500 text-6xl mb-4">⚠️</div>
                    <h3 class="text-xl font-bold text-gray-800 mb-2">Error Loading App</h3>
                    <p class="text-sm text-gray-600 mb-4">${message}</p>
                    <button onclick="location.reload()" class="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700">
                        Reload Page
                    </button>
                </div>
            </div>
        `;
    }
}

function initializeAppUI() {
    console.log('initializeAppUI called'); // Debug
    
    const loader = document.getElementById('loading');
    
    // Section elements
    const sections = {
        home: document.getElementById('homeSection'),
        invite: document.getElementById('inviteSection'),
        wallet: document.getElementById('walletSection'),
        profile: document.getElementById('profileSection')
    };

    console.log('Sections found:', {
        home: !!sections.home,
        invite: !!sections.invite,
        wallet: !!sections.wallet,
        profile: !!sections.profile
    }); // Debug

    // Footer buttons
    const buttons = {
        home: document.getElementById('homeBtn'),
        invite: document.getElementById('inviteBtn'),
        wallet: document.getElementById('walletBtn'),
        profile: document.getElementById('profileBtn')
    };

    console.log('Buttons found:', {
        home: !!buttons.home,
        invite: !!buttons.invite,
        wallet: !!buttons.wallet,
        profile: !!buttons.profile
    }); // Debug

    /**
     * Switch between pages
     */
    async function switchPage(pageName) {
        console.log('Switching to page:', pageName); // Debug
        
        // Verify modules are loaded
        if (!modulesLoaded) {
            console.error('Modules not loaded yet!'); // Debug
            await loadModules();
        }
        
        // Hide all sections
        Object.values(sections).forEach(section => {
            if(section) section.classList.remove('active');
        });

        // Reset all button styles
        Object.values(buttons).forEach(btn => {
            if(btn) {
                btn.classList.remove('active', 'text-green-600');
                btn.classList.add('text-gray-600');
            }
        });

        // Show selected section
        if (sections[pageName]) {
            sections[pageName].classList.add('active');
            console.log('Section activated:', pageName); // Debug
        } else {
            console.error('Section not found:', pageName); // Debug
            return;
        }

        // Highlight selected button
        if (buttons[pageName]) {
            buttons[pageName].classList.add('active', 'text-green-600');
            buttons[pageName].classList.remove('text-gray-600');
        }

        // Load page data
        try {
            console.log('Loading page data for:', pageName); // Debug
            
            // Verify Firebase is ready
            if (!window.firebaseAuth || !window.firebaseDB) {
                console.error('Firebase not ready!'); // Debug
                console.log('firebaseAuth:', window.firebaseAuth); // Debug
                console.log('firebaseDB:', window.firebaseDB); // Debug
                throw new Error('Firebase not initialized');
            }
            
            // Verify user is still authenticated
            if (!window.firebaseAuth.currentUser) {
                console.error('No authenticated user!'); // Debug
                console.log('Waiting for authentication...'); // Debug
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                if (!window.firebaseAuth.currentUser) {
                    throw new Error('User not authenticated');
                }
            }
            
            console.log('Current user:', window.firebaseAuth.currentUser.email); // Debug
            
            switch (pageName) {
                case 'home':
                    if(typeof initHome === 'function') {
                        console.log('Calling initHome'); // Debug
                        await initHome();
                        console.log('initHome completed'); // Debug
                    } else {
                        console.error('initHome is not a function'); // Debug
                    }
                    break;
                case 'invite':
                    if(typeof initInvite === 'function') {
                        console.log('Calling initInvite'); // Debug
                        await initInvite();
                        console.log('initInvite completed'); // Debug
                    } else {
                        console.error('initInvite is not a function'); // Debug
                    }
                    break;
                case 'wallet':
                    if(typeof initWallet === 'function') {
                        console.log('Calling initWallet'); // Debug
                        await initWallet();
                        console.log('initWallet completed'); // Debug
                    } else {
                        console.error('initWallet is not a function'); // Debug
                    }
                    break;
                case 'profile':
                    if(typeof initProfile === 'function') {
                        console.log('Calling initProfile'); // Debug
                        await initProfile();
                        console.log('initProfile completed'); // Debug
                    } else {
                        console.error('initProfile is not a function'); // Debug
                    }
                    break;
            }
            
            console.log('Page data loaded for:', pageName); // Debug
        } catch (error) {
            console.error(`Error loading ${pageName}:`, error);
            console.error('Error name:', error.name); // Debug
            console.error('Error message:', error.message); // Debug
            console.error('Error stack:', error.stack); // Debug
            
            // Show error in the section
            if (sections[pageName]) {
                sections[pageName].innerHTML = `
                    <div class="flex flex-col items-center justify-center h-full p-4">
                        <div class="text-center max-w-md">
                            <div class="text-red-500 text-6xl mb-4">⚠️</div>
                            <h3 class="text-xl font-bold text-gray-800 mb-2">Error Loading Page</h3>
                            <p class="text-sm text-gray-600 mb-2">${error.message}</p>
                            <p class="text-xs text-gray-400 mb-4">Error: ${error.name}</p>
                            <button onclick="location.reload()" class="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
                                Reload Page
                            </button>
                        </div>
                    </div>
                `;
            }
        }
    }

    // Add click event listeners to buttons
    if(buttons.home) {
        buttons.home.addEventListener('click', () => switchPage('home'));
        console.log('Home button listener added'); // Debug
    }
    if(buttons.invite) {
        buttons.invite.addEventListener('click', () => switchPage('invite'));
        console.log('Invite button listener added'); // Debug
    }
    if(buttons.wallet) {
        buttons.wallet.addEventListener('click', () => switchPage('wallet'));
        console.log('Wallet button listener added'); // Debug
    }
    if(buttons.profile) {
        buttons.profile.addEventListener('click', () => switchPage('profile'));
        console.log('Profile button listener added'); // Debug
    }

    // Load app after delay
    setTimeout(() => {
        console.log('Hiding loader and loading home page...'); // Debug
        if(loader) loader.style.display = 'none';
        switchPage('home');
    }, 1500); // Increased to 1.5 seconds for better stability
}

// Global logout function
window.logout = async function() {
    if (confirm('Are you sure you want to logout?')) {
        try {
            console.log('Logging out...'); // Debug
            await auth.signOut();
            console.log('Signed out successfully'); // Debug
            window.location.href = 'login.html';
        } catch (error) {
            console.error('Logout error:', error);
            alert('Error logging out. Please try again.');
        }
    }
};