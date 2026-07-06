/* ==================================================
   1. UTILITIES & STATE
================================================= */
const state = {
    musicPlaying: false,
    currentScreen: 'screen-loading',
    gameFlippedCount: 0,
    flippedCards: new Set(),
    isTyping: false
};

// Generate Twinkling Stars
function initStars() {
    const container = document.getElementById('starsContainer');
    if (!container) return;
    const numStars = 60;
    for (let i = 0; i < numStars; i++) {
        const star = document.createElement('div');
        star.classList.add('star');
        const size = Math.random() * 3 + 1;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.left = `${Math.random() * 100}%`;
        star.style.animationDuration = `${Math.random() * 3 + 2}s`;
        star.style.animationDelay = `${Math.random() * 3}s`;
        container.appendChild(star);
    }
}

// Custom Screen Navigation
function navigateTo(fromId, toId) {
    const fromScreen = document.getElementById(fromId);
    const toScreen = document.getElementById(toId);
    
    if (fromScreen && toScreen) {
        fromScreen.style.opacity = '0';
        fromScreen.style.transform = 'scale(0.96)';
        fromScreen.style.pointerEvents = 'none';
        
        setTimeout(() => {
            fromScreen.classList.remove('active');
            toScreen.classList.add('active');
            
            // Trigger screen-specific initializers
            onScreenActivated(toId);
            
            // Force reflow
            toScreen.offsetHeight;
            
            toScreen.style.opacity = '1';
            toScreen.style.transform = 'scale(1)';
            toScreen.style.pointerEvents = 'auto';
            state.currentScreen = toId;
        }, 400);
    }
}

/* ==================================================
   2. MUSIC SYSTEM
================================================= */
const musicController = document.getElementById('musicController');
const musicBtn = document.getElementById('musicBtn');
const bgMusic = document.getElementById('bgMusic');

if (musicBtn && bgMusic) {
    musicBtn.addEventListener('click', toggleMusic);
}

function toggleMusic() {
    if (state.musicPlaying) {
        bgMusic.pause();
        musicController.classList.remove('playing');
        state.musicPlaying = false;
    } else {
        // Try playing
        bgMusic.play().then(() => {
            musicController.classList.add('playing');
            state.musicPlaying = true;
        }).catch(err => {
            console.log("Muted autoplay blocked by browser, user needs interaction.");
        });
    }
}

function forcePlayMusic() {
    if (!state.musicPlaying && bgMusic) {
        bgMusic.play().then(() => {
            musicController.classList.add('playing');
            state.musicPlaying = true;
        }).catch(err => {
            console.log("Autoplay was prevented, waiting for next touch.");
        });
    }
}

/* ==================================================
   3. STAGE 1: LOADING TIMELINE
================================================= */
function runLoadingSequence() {
    const progressFill = document.getElementById('progressFill');
    const statusText = document.getElementById('loadingStatus');
    const startBtnContainer = document.getElementById('startBtnContainer');
    
    if (!progressFill || !statusText) return;
    
    let progress = 0;
    const intervalTime = 40; // Total 4 seconds (100 * 40ms)
    
    const statusMessages = [
        { limit: 25, text: "Đang quét cơ sở dữ liệu kết nối cũ..." },
        { limit: 55, text: "Phát hiện một tín hiệu đồng điệu đặc biệt..." },
        { limit: 80, text: "Đang phục hồi Match từng bắt đầu từ một lần quẹt vu vơ..." },
        { limit: 99, text: "Kết quả tìm thấy: 1 người đặc biệt..." },
        { limit: 100, text: "Kết nối thành công! Đã sẵn sàng." }
    ];
    
    const timer = setInterval(() => {
        progress += 1;
        progressFill.style.width = `${progress}%`;
        
        // Find text message
        const msg = statusMessages.find(m => progress <= m.limit);
        if (msg) statusText.innerText = msg.text;
        
        if (progress >= 100) {
            clearInterval(timer);
            setTimeout(() => {
                startBtnContainer.classList.add('visible');
            }, 300);
        }
    }, intervalTime);
}

// Wire loading button
const btnGoToProfile = document.getElementById('btnGoToProfile');
if (btnGoToProfile) {
    btnGoToProfile.addEventListener('click', () => {
        forcePlayMusic();
        navigateTo('screen-loading', 'screen-profile');
    });
}

/* ==================================================
   4. TINDER-STYLE CARD SWIPE CONTROLS
================================================= */
function setupSwipeCard(cardId, onSwipeRight, onSwipeLeft) {
    const card = document.getElementById(cardId);
    if (!card) return;
    
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let currentY = 0;
    let isDragging = false;
    
    const threshold = 120; // Threshold in px to trigger swipe
    
    // Mouse Events
    card.addEventListener('mousedown', dragStart);
    window.addEventListener('mousemove', dragMove);
    window.addEventListener('mouseup', dragEnd);
    
    // Touch Events
    card.addEventListener('touchstart', dragStart, { passive: true });
    window.addEventListener('touchmove', dragMove, { passive: false });
    window.addEventListener('touchend', dragEnd);
    
    function dragStart(e) {
        if (state.currentScreen !== card.parentElement.parentElement.id && cardId !== 'profileCard') return;
        isDragging = true;
        
        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
        
        startX = clientX;
        startY = clientY;
        card.style.transition = 'none';
    }
    
    function dragMove(e) {
        if (!isDragging) return;
        
        const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
        const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY;
        
        currentX = clientX - startX;
        currentY = clientY - startY;
        
        // Prevent scroll on touch devices while dragging card
        if (e.cancelable) e.preventDefault();
        
        const rotate = currentX * 0.08;
        card.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${rotate}deg)`;
    }
    
    function dragEnd() {
        if (!isDragging) return;
        isDragging = false;
        
        card.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.2)';
        
        if (currentX > threshold) {
            // Swipe Right (Accept / Next)
            swipeCardRightAnimation(card, onSwipeRight);
        } else if (currentX < -threshold) {
            // Swipe Left (Reject / Back)
            swipeCardLeftAnimation(card, onSwipeLeft);
        } else {
            // Reset position
            card.style.transform = 'translate(0px, 0px) rotate(0deg)';
        }
        
        // Clear coordinates
        startX = startY = currentX = currentY = 0;
    }
}

function swipeCardRightAnimation(card, callback) {
    card.style.transition = 'transform 0.5s ease, opacity 0.5s ease';
    card.style.transform = 'translate(180%, 40px) rotate(35deg)';
    card.style.opacity = '0';
    setTimeout(() => {
        if (callback) callback();
        // Reset card style for future returns
        setTimeout(() => {
            card.style.transform = 'translate(0, 0) rotate(0)';
            card.style.opacity = '1';
            card.style.transition = '';
        }, 500);
    }, 300);
}

function swipeCardLeftAnimation(card, callback) {
    card.style.transition = 'transform 0.5s ease, opacity 0.5s ease';
    card.style.transform = 'translate(-180%, 40px) rotate(-35deg)';
    card.style.opacity = '0';
    setTimeout(() => {
        if (callback) callback();
        // Reset card style for future returns
        setTimeout(() => {
            card.style.transform = 'translate(0, 0) rotate(0)';
            card.style.opacity = '1';
            card.style.transition = '';
        }, 500);
    }, 300);
}

// Setup Tinder interactions
setupSwipeCard('profileCard', 
    () => navigateTo('screen-profile', 'screen-swipe1'), // Right swipe: Next screen
    () => { // Left swipe: Shake card or back to loading
        const card = document.getElementById('profileCard');
        card.style.transform = 'translate(-50px, 0) rotate(-5deg)';
        setTimeout(() => { card.style.transform = 'translate(0,0) rotate(0)'; }, 200);
    }
);

setupSwipeCard('swipeCard1', 
    () => navigateTo('screen-swipe1', 'screen-swipe2'),
    () => navigateTo('screen-swipe1', 'screen-profile')
);

setupSwipeCard('swipeCard2', 
    () => navigateTo('screen-swipe2', 'screen-swipe3'),
    () => navigateTo('screen-swipe2', 'screen-swipe1')
);

setupSwipeCard('swipeCard3', 
    () => navigateTo('screen-swipe3', 'screen-minigame'),
    () => navigateTo('screen-swipe3', 'screen-swipe2')
);

// Profile Card controls click binds
const profileReject = document.getElementById('profileReject');
const profileAccept = document.getElementById('profileAccept');
const profileSpark = document.getElementById('profileSpark');

if (profileReject) {
    profileReject.addEventListener('click', () => {
        const card = document.getElementById('profileCard');
        swipeCardLeftAnimation(card, () => {
            // Show custom message
            alert("Nút này bị lỗi rồi hihi! Bạn không thể từ chối đâu 😜");
        });
    });
}
if (profileAccept) {
    profileAccept.addEventListener('click', () => {
        const card = document.getElementById('profileCard');
        swipeCardRightAnimation(card, () => navigateTo('screen-profile', 'screen-swipe1'));
    });
}
if (profileSpark) {
    profileSpark.addEventListener('click', () => {
        const card = document.getElementById('profileCard');
        swipeCardRightAnimation(card, () => navigateTo('screen-profile', 'screen-swipe1'));
    });
}

// Helper swipe actions for generic screen buttons
function swipeRight(cardId, nextScreenId) {
    const card = document.getElementById(cardId);
    swipeCardRightAnimation(card, () => navigateTo(card.parentElement.parentElement.id, nextScreenId));
}

function swipeLeft(cardId, prevScreenId) {
    const card = document.getElementById(cardId);
    swipeCardLeftAnimation(card, () => navigateTo(card.parentElement.parentElement.id, prevScreenId));
}

/* ==================================================
   5. SCREEN SPECIFIC TRIGGER LOGICS
================================================= */
let chatBubblesInterval = null;

function onScreenActivated(screenId) {
    // Clear chat intervals if leaving Screen 4
    if (screenId !== 'screen-swipe2') {
        clearInterval(chatBubblesInterval);
        chatBubblesInterval = null;
    }

    if (screenId === 'screen-swipe2') {
        startChatBubbles();
    } else if (screenId === 'screen-result') {
        startDiagnosticProgress();
    } else if (screenId === 'screen-confession') {
        startConfessionLetter();
    }
}

// Chat bubbles generator (Screen 4)
function startChatBubbles() {
    const container = document.getElementById('chatBubbles');
    if (!container) return;
    container.innerHTML = '';
    
    const messages = [
        { text: "Ủa quen quen nha? 🤭", side: "received" },
        { text: "Chào cậu, mình quen nhau trước đây chưa? 😁", side: "sent" },
        { text: "Nghe đồn Mi Nhon đáng yêu lắm nha!", side: "received" },
        { text: "Hôm nay của em thế nào? 🥰", side: "sent" },
        { text: "Cười suốt cả ngày vì tin nhắn ai đó...", side: "received" },
        { text: "Chúng mình gặp nhau nha? ☕", side: "sent" }
    ];
    
    let index = 0;
    
    function spawnBubble() {
        if (index >= messages.length) {
            index = 0; // Loop messages
        }
        
        const data = messages[index++];
        const bubble = document.createElement('div');
        bubble.classList.add('chat-bubble', data.side);
        bubble.innerText = data.text;
        
        // Random Y offset to distribute them slightly
        const randomTop = Math.random() * 40 + 20; // range 20% to 60%
        bubble.style.top = `${randomTop}%`;
        
        container.appendChild(bubble);
        
        // Auto remove
        setTimeout(() => {
            bubble.remove();
        }, 4000);
    }
    
    // Spawn first
    spawnBubble();
    // Periodically spawn
    chatBubblesInterval = setInterval(spawnBubble, 2200);
}

/* ==================================================
   6. STAGE 6: MINI GAME LOGIC
================================================= */
function flipCard(cardNumber) {
    const card = document.getElementById(`gcard-${cardNumber}`);
    if (!card) return;
    
    if (!card.classList.contains('flipped')) {
        card.classList.add('flipped');
        state.flippedCards.add(cardNumber);
        
        // Show proceed footer if at least 1 card is flipped
        if (state.flippedCards.size >= 1) {
            const footer = document.getElementById('minigameFooter');
            if (footer) {
                footer.style.display = 'block';
            }
        }
    }
}

const btnFinishGame = document.getElementById('btnFinishGame');
if (btnFinishGame) {
    btnFinishGame.addEventListener('click', () => {
        navigateTo('screen-minigame', 'screen-result');
    });
}

/* ==================================================
   7. STAGE 7: DIAGNOSTIC LOGIC
================================================= */
function startDiagnosticProgress() {
    const btnReveal = document.getElementById('btnRevealConfession');
    const statement = document.getElementById('resultStatement');
    
    if (btnReveal) btnReveal.style.display = 'none';
    if (statement) statement.style.display = 'none';
    
    // The console lines run automatically via CSS delayed animation
    // We just wait and show the final result and buttons
    setTimeout(() => {
        if (statement) {
            statement.style.display = 'block';
        }
        setTimeout(() => {
            if (btnReveal) {
                btnReveal.style.display = 'inline-flex';
                btnReveal.classList.add('fadeInUp');
            }
        }, 1200);
    }, 3200);
}

const btnRevealConfession = document.getElementById('btnRevealConfession');
if (btnRevealConfession) {
    btnRevealConfession.addEventListener('click', () => {
        navigateTo('screen-result', 'screen-confession');
    });
}

/* ==================================================
   8. STAGE 8: CONFESSION TYPEWRITER &letter
================================================= */
function startConfessionLetter() {
    const container = document.getElementById('typewriterText');
    const choice = document.getElementById('confessionChoice');
    
    if (!container || !choice) return;
    if (state.isTyping) return;
    
    state.isTyping = true;
    container.innerHTML = '';
    choice.style.display = 'none';
    
    const lines = [
        "Độc thân Anh boi thấy cũng vui đó...",
        "Cho tới khi Anh boi nhận ra:",
        "Chuyện vui nhất của Anh boi dạo này lại toàn có em trong đó.",
        "Vậy nên hôm nay...",
        "Anh boi không muốn chỉ là một người từng match với em nữa.",
        "Anh boi muốn được nghiêm túc bước vào câu chuyện của em.",
        "Em làm bạn gái Anh boi nha? ❤️"
    ];
    
    let lineIdx = 0;
    
    function typeNextLine() {
        if (lineIdx < lines.length) {
            const line = document.createElement('span');
            line.classList.add('typewriter-line');
            
            // Check if it's the final punchline to highlight it
            if (lineIdx === lines.length - 1) {
                line.classList.add('typewriter-highlight');
            }
            
            line.innerText = lines[lineIdx++];
            container.appendChild(line);
            
            // Next line after delay
            setTimeout(typeNextLine, 2000);
        } else {
            // Typing complete, show choice buttons
            state.isTyping = false;
            choice.style.display = 'flex';
            choice.classList.add('fadeInUp');
        }
    }
    
    setTimeout(typeNextLine, 500);
}

// Confession Buttons Logic
const btnYes = document.getElementById('btnYes');

function triggerYesChoice() {
    navigateTo('screen-confession', 'screen-success');
    startCelebration();
}

if (btnYes) {
    btnYes.addEventListener('click', triggerYesChoice);
}

/* ==================================================
   9. CELEBRATION EFFECTS (CONFETTI / HEARTS)
================================================= */
let celebrationInterval = null;
let animationFrameId = null;

function startCelebration() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Resize canvas
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    const particles = [];
    const hearts = [];
    const colors = ['#ff4b72', '#8a2be2', '#ff007f', '#ff80bf', '#d83155', '#ffffff'];
    
    // Confetti class
    class Confetti {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * -canvas.height - 20;
            this.size = Math.random() * 6 + 4;
            this.color = colors[Math.floor(Math.random() * colors.length)];
            this.speedX = Math.random() * 4 - 2;
            this.speedY = Math.random() * 3 + 4;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = Math.random() * 4 - 2;
        }
        
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.rotation += this.rotationSpeed;
            
            // Re-spawn if out of screen
            if (this.y > canvas.height) {
                this.y = -20;
                this.x = Math.random() * canvas.width;
            }
        }
        
        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate((this.rotation * Math.PI) / 180);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
            ctx.restore();
        }
    }
    
    // Floating Hearts class
    class FloatingHeart {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = canvas.height + 20 + Math.random() * 100;
            this.size = Math.random() * 15 + 10;
            this.speedY = Math.random() * 2 + 1.5;
            this.wiggle = Math.random() * 2;
            this.wiggleSpeed = Math.random() * 0.02 + 0.01;
            this.opacity = Math.random() * 0.4 + 0.6;
        }
        
        update() {
            this.y -= this.speedY;
            this.x += Math.sin(this.y * this.wiggleSpeed) * this.wiggle;
            
            // Re-spawn
            if (this.y < -20) {
                this.y = canvas.height + 20;
                this.x = Math.random() * canvas.width;
            }
        }
        
        draw() {
            ctx.save();
            ctx.globalAlpha = this.opacity;
            ctx.fillStyle = '#ff4b72';
            
            // Draw heart shape
            ctx.beginPath();
            const x = this.x;
            const y = this.y;
            const size = this.size;
            
            ctx.moveTo(x, y + size / 4);
            ctx.quadraticCurveTo(x, y, x + size / 2, y);
            ctx.quadraticCurveTo(x + size, y, x + size, y + size / 3);
            ctx.quadraticCurveTo(x + size, y + (size * 2) / 3, x + size / 2, y + size);
            ctx.quadraticCurveTo(x, y + (size * 2) / 3, x, y + size / 3);
            ctx.quadraticCurveTo(x, y, x + size / 2, y);
            
            ctx.fill();
            ctx.restore();
        }
    }
    
    // Initialize elements
    for (let i = 0; i < 100; i++) {
        particles.push(new Confetti());
    }
    for (let i = 0; i < 30; i++) {
        hearts.push(new FloatingHeart());
    }
    
    // Animation loop
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        
        hearts.forEach(h => {
            h.update();
            h.draw();
        });
        
        animationFrameId = requestAnimationFrame(animate);
    }
    
    animate();
}

/* ==================================================
   10. INITIALIZATION
================================================= */
document.addEventListener('DOMContentLoaded', () => {
    initStars();
    runLoadingSequence();
});
