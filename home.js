import { ref, get } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { handleMiningClick, startMiningTimer, stopMiningTimer } from './mining.js';

// DOM এলিমেন্ট সিলেক্টর ভেরিয়েবল
let balanceDisplay = null;
let miningBtn = null;
let timerDisplay = null;
let currentUser = null;

/**
 * হোম পেজ ইনিশিয়ালাইজ করার ফাংশন
 * এটি index.js থেকে কল করা হয়
 */
export async function initHome() {
    const section = document.getElementById('homeSection');
    
    // Firebase থেকে user তথ্য নেওয়া
    currentUser = window.firebaseAuth?.currentUser;
    
    if (!currentUser) {
        console.error('User not authenticated');
        return;
    }
    
    // যদি HTML আগে থেকেই রেন্ডার করা না থাকে, তবে তা তৈরি করুন
    if (section.innerHTML.trim() === '') {
        renderHomeStructure(section);
    }

    // এলিমেন্টগুলো ভেরিয়েবলে সংরক্ষণ করা
    balanceDisplay = document.getElementById('balanceDisplay');
    miningBtn = document.getElementById('miningBtn');
    timerDisplay = document.getElementById('timerDisplay');

    // ইভেন্ট লিসেনার যোগ করা
    if (miningBtn) {
        // পুরনো লিসেনার এড়াতে নতুন করে ক্লোন করে লিসেনার যোগ করা হচ্ছে
        const newBtn = miningBtn.cloneNode(true);
        miningBtn.parentNode.replaceChild(newBtn, miningBtn);
        miningBtn = newBtn;
        
        miningBtn.addEventListener('click', () => handleMiningClick(updateHomeUI));
    }

    // UI আপডেট করা (ব্যালেন্স এবং বাটনের অবস্থা)
    await updateHomeUI();
    
    // টাইমার লুপ চালু রাখা
    startMiningTimer(updateHomeUI);
}

/**
 * হোম পেজের HTML স্ট্রাকচার - হোয়াইট থিম এবং প্রফেশনাল লুক (বাটন গ্রিড ছাড়া)
 */
function renderHomeStructure(container) {
    container.innerHTML = `
        <div class="home-container">
            
            <!-- ব্যালেন্স ডিসপ্লে (ব্যানারের উপরে) -->
             <div class="top-bar">
                <div class="balance-info">
                    <p class="balance-label">⚡ <span id="miningRate">0.000</span> RP/h</p>
                    <p class="referral-info">👥 0/0</p>
                </div>
            </div>

            <!-- মেইন ব্যানার এরিয়া -->
            <div class="banner-section">
                <img src="Banner.png" alt="Mining Banner" class="banner-image">
                
                <!-- মাইনিং বাটন -->
                <button id="miningBtn" class="start-button">
                    Start
                </button>
            </div>

            <!-- টাইমার ডিসপ্লে -->
            <div id="timerDisplay" class="timer-section">
                Ready to Mine
            </div>

            <!-- ডেসক্রিপশন -->
            <div class="description-section">
                <p class="description-text">
                    Re Point Network is striving to become a sustainable future for blockchain, 
                    bridges the gap between blockchain and real-world applications.
                </p>
            </div>

            <!-- মেইন ব্যালেন্স -->
            <div class="main-balance-container">
                <p class="main-balance-label">Total Balance</p>
                <h2 class="main-balance-amount">
                    <span id="balanceDisplay">0.00</span> RP
                </h2>
            </div>
        </div>

        <style>
            /* মেইন কন্টেইনার - সাদা ব্যাকগ্রাউন্ড */
            .home-container {
                min-height: 100vh;
                background-color: #ffffff; /* সাদা */
                color: #333333;
                padding-bottom: 90px;
                position: relative;
                font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            }

            /* টপ বার */
            .top-bar {
                padding: 15px 20px;
                background: #ffffff;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .balance-info {
                display: flex;
                width: 100%;
                justify-content: space-between;
                align-items: center;
                font-weight: 600;
                color: #555;
            }

            /* ব্যানার সেকশন */
            .banner-section {
                width: 100%;
                height: 350px;
                position: relative;
                overflow: hidden;
            }

            .banner-image {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }

            /* স্টার্ট বাটন */
            .start-button {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 160px;
                height: 160px;
                border-radius: 50%;
                background: #258a47; /* সলিড গ্রিন */
                color: white;
                font-size: 24px;
                font-weight: 600;
                border: none;
                box-shadow: 0 10px 25px rgba(37, 138, 71, 0.4);
                cursor: pointer;
                transition: all 0.3s ease;
                z-index: 10;
            }

            .start-button:hover:not(:disabled) {
                transform: translate(-50%, -50%) scale(1.05);
                box-shadow: 0 15px 35px rgba(37, 138, 71, 0.5);
            }

            .start-button:active:not(:disabled) {
                transform: translate(-50%, -50%) scale(0.95);
            }

            .start-button:disabled {
                opacity: 0.9;
                cursor: default;
            }

            .start-button.claim {
                background: #e67e22;
                animation: pulse-claim 2s infinite;
            }

            @keyframes pulse-claim {
                0% { box-shadow: 0 0 0 0 rgba(230, 126, 34, 0.4); }
                70% { box-shadow: 0 0 0 20px rgba(230, 126, 34, 0); }
                100% { box-shadow: 0 0 0 0 rgba(230, 126, 34, 0); }
            }

            /* Spinner */
            .spinner-container {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 8px;
            }

            .spinner {
                border: 3px solid rgba(255, 255, 255, 0.3);
                border-top: 3px solid white;
                border-radius: 50%;
                width: 30px;
                height: 30px;
                animation: spin 1s linear infinite;
            }

            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            
            .spinner-text { font-size: 14px; }

            /* টাইমার সেকশন */
            .timer-section {
                text-align: center;
                padding: 10px;
                margin-top: 20px; /* স্পেস একটু বাড়ানো হয়েছে */
                font-size: 15px;
                font-weight: 600;
                color: #258a47;
            }

            /* ডেসক্রিপশন */
            .description-section {
                padding: 15px 25px;
                margin-top: 10px;
            }

            .description-text {
                color: #333333;
                font-size: 15px;
                line-height: 1.5;
                text-align: center; /* গ্রিড নেই তাই সেন্টার দেখতে ভালো লাগবে */
            }

            /* মেইন ব্যালেন্স ডিসপ্লে */
            .main-balance-container {
                text-align: center;
                padding: 20px;
                background: #f8f9fa;
                margin: 20px;
                border-radius: 12px;
                border: 1px solid #e9ecef;
            }

            .main-balance-label {
                font-size: 14px;
                color: #666;
                margin-bottom: 5px;
            }

            .main-balance-amount {
                font-size: 28px;
                color: #1f2937;
                font-weight: 700;
                margin: 0;
            }

            /* রেসপন্সিভ */
            @media (max-width: 480px) {
                .start-button {
                    width: 140px;
                    height: 140px;
                    font-size: 20px;
                }
                
                .banner-section {
                    height: 300px;
                }
            }
        </style>
    `;
}

/**
 * UI আপডেট করার লজিক
 */
export async function updateHomeUI() {
    if (!currentUser || !window.firebaseDB) return;
    
    try {
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return;
        
        const userData = snapshot.val();
        const balance = userData.balance || 0;
        const miningData = userData.miningData || {};
        
        // ব্যালেন্স আপডেট
        if(balanceDisplay) {
            balanceDisplay.innerText = balance.toFixed(2);
        }

        const now = Date.now();
        const miningEnd = miningData.endTime;

        if (!miningBtn || !timerDisplay) return;

        if (miningData.isMining && miningEnd) {
            const distance = miningEnd - now;
            
            if (distance > 0) {
                // মাইনিং চলছে
                miningBtn.innerHTML = `
                    <div class="spinner-container">
                        <div class="spinner"></div>
                        <span class="spinner-text">Mining...</span>
                    </div>
                `;
                miningBtn.disabled = true; 
                miningBtn.classList.remove('claim');
                
                // টাইমার আপডেট
                const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((distance % (1000 * 60)) / 1000);
                timerDisplay.innerText = `⏱️ Mining ends in: ${hours}h ${minutes}m ${seconds}s`;
            } else {
                // মাইনিং শেষ - ক্লেইম করার সময়
                miningBtn.innerHTML = `Claim`;
                miningBtn.disabled = false;
                miningBtn.classList.add('claim');
                timerDisplay.innerText = "✅ Mining Complete! Claim reward.";
            }
        } else {
            // শুরুতে বা ক্লেইম করার পর
            miningBtn.innerHTML = `Start`;
            miningBtn.disabled = false;
            miningBtn.classList.remove('claim');
            timerDisplay.innerText = "Ready to Mine";
        }
    } catch (error) {
        console.error('Error updating UI:', error);
    }
}

// Export করা যাতে mining.js থেকে ব্যবহার করা যায়
export function getCurrentUser() {
    return currentUser;
}

export function getBalanceDisplay() {
    return balanceDisplay;
}