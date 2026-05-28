// 1. Firebase Initializers (Compat Mode)
// ==========================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "SENDER_ID",
  appId: "APP_ID"
};

let db = null;
try {
  // If config is modified by user, try initializing.
  if(firebaseConfig.apiKey !== "YOUR_API_KEY") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    document.getElementById('network-status').innerText = "ONLINE MODE";
  } else {
    showFirebaseError("오프라인 모드: 파이어베이스 설정이 필요합니다.");
  }
} catch (e) {
  console.warn("파이어베이스 초기화에 실패했습니다.", e);
  showFirebaseError("기지국 연결 실패. 오프라인 모드로 자동 전환합니다.");
}

function showFirebaseError(msg) {
  const container = document.getElementById('firebase-error-container');
  const text = document.getElementById('error-text');
  if(container && text) {
    container.style.display = 'flex';
    text.innerText = msg;
  }
}

// ==========================================
// 2. Routing Logic (SPA Navigation)
// ==========================================
window.navigate = function(pageId) {
  // Hide all sections
  document.querySelectorAll('.page-section').forEach(section => {
    section.classList.remove('active');
  });
  
  // Show target section
  const target = document.getElementById(`page-${pageId}`);
  if (target) {
    target.classList.add('active');
  }

  // Update nav highlights - Enhanced Logic
  document.querySelectorAll('.main-nav a').forEach(link => {
    link.classList.remove('active');
    if(link.getAttribute('onclick').includes(`navigate('${pageId}')`)) {
      link.classList.add('active');
    }
  });

  // Close mobile nav if open
  document.querySelector('.main-nav').classList.remove('open');

  // Smooth scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // If navigating to board, fetch the data
  if(pageId === 'board') {
    fetchPosts();
  }
  
  // If navigating to About (where stats are), trigger stats animation
  if(pageId === 'about') {
    animateStats();
  }
};


// ==========================================
// Mock Data (For demonstration when Firebase isn't set up)
// ==========================================
let mockPosts = [
  { title: "[도전장] 다음 주 아레나에서 PHASE 1 기체 테스트전 신청합니다.", author: "붉은 수성", createdAt: new Date() },
  { title: "오버드라이브 부스터 쿨다운 패치 내역 공유 (비퍼블릭 릴리즈)", author: "치프 엔진니어", createdAt: new Date(Date.now() - 86400000) },
  { title: "STRIKER-V 테스트 타격 후기 - 왼쪽 장갑 완전 파손", author: "테스터 04", createdAt: new Date(Date.now() - 172800000) }
];


// ==========================================
// 3. Board CRUD Logic 
// ==========================================
const boardList = document.getElementById('board-list');

async function fetchPosts() {
  boardList.innerHTML = `<tr><td colspan="4">통신 기록을 불러오고 있습니다...</td></tr>`;

  if (!db) {
    // Render Mock Data
    setTimeout(() => {
      boardList.innerHTML = "";
      if(mockPosts.length === 0) {
        boardList.innerHTML = `<tr><td colspan="4">수신된 메시지가 없습니다.</td></tr>`;
        return;
      }
      
      let index = mockPosts.length;
      mockPosts.forEach(data => {
        const dateStr = data.createdAt ? new Date(data.createdAt).toLocaleDateString() : '-';
        boardList.innerHTML += `
          <tr>
            <td style="color:var(--primary-color); font-weight:800;">#${index--}</td>
            <td style="text-align:left; font-weight:600; color:#fff;">${data.title}</td>
            <td style="color:#d1d5db;">${data.author}</td>
            <td>${dateStr}</td>
          </tr>
        `;
      });
    }, 500); // simulate network delay
    return;
  }

  // Real Firebase Logic
  try {
    const querySnapshot = await db.collection("posts").orderBy("createdAt", "desc").get();
    boardList.innerHTML = "";
    let index = querySnapshot.size;
    
    if (querySnapshot.empty) {
      boardList.innerHTML = `<tr><td colspan="4">수신된 메시지가 없습니다.</td></tr>`;
      return;
    }

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const dateStr = data.createdAt ? new Date(data.createdAt.toDate()).toLocaleDateString() : '-';
      boardList.innerHTML += `
        <tr>
          <td style="color:var(--primary-color); font-weight:800;">#${index--}</td>
          <td style="text-align:left; font-weight:600; color:#fff;">${data.title}</td>
          <td style="color:#d1d5db;">${data.author}</td>
          <td>${dateStr}</td>
        </tr>
      `;
    });
  } catch(e) {
    console.error("데이터 로드 에러:", e);
    showFirebaseError("데이터망 접속 오류. 오프라인 기록을 표시합니다.");
    
    // Fallback to mock data on error
    db = null;
    fetchPosts();
  }
}

// ==========================================
// 4. Modal Form Logic (Create Post)
// ==========================================
const writeModal = document.getElementById('write-modal');
const btnShowForm = document.getElementById('btn-show-form');
const btnCloseModal = document.getElementById('btn-close-modal');
const writeForm = document.getElementById('write-form');

if (btnShowForm) {
  btnShowForm.addEventListener('click', () => {
    if(writeModal) {
      writeModal.classList.add('show');
      document.getElementById('post-title').focus(); // Accessibility focus
    }
  });
}

if (btnCloseModal) {
  btnCloseModal.addEventListener('click', () => {
    if(writeModal) writeModal.classList.remove('show');
  });
}

// Close when clicking outside
window.addEventListener('click', (e) => {
  if (e.target === writeModal) {
    writeModal.classList.remove('show');
  }
});

// Submit Post Form
if (writeForm) {
  writeForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('post-title').value;
    const author = document.getElementById('post-author').value;
    const content = document.getElementById('post-content').value;

    const submitBtn = writeForm.querySelector('.submit-btn');
    if(submitBtn) {
      submitBtn.innerHTML = "전송 중... <i class='fas fa-spinner fa-spin'></i>";
      submitBtn.disabled = true;
    }

    if (!db) {
      // Mock Data Save
      setTimeout(() => {
        mockPosts.unshift({ title, author, content, createdAt: new Date() });
        alert("통신 메시지가 성공적으로 전송되었습니다!");
        writeForm.reset();
        if(writeModal) writeModal.classList.remove('show');
        fetchPosts(); 
        if(submitBtn) {
          submitBtn.innerHTML = "전송하기 <i class='fas fa-paper-plane'></i>";
          submitBtn.disabled = false;
        }
      }, 500);
      return;
    }

    // Real DB Save
    try {
      await db.collection("posts").add({
        title: title,
        content: content,
        author: author,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      alert("통신 메시지가 성공적으로 전송되었습니다!");
      writeForm.reset();
      if(writeModal) writeModal.classList.remove('show');
      fetchPosts(); 
    } catch (err) {
      console.error("작성 에러:", err);
      alert("송신 오류. 기지국 연결을 확인하세요.");
    } finally {
      if(submitBtn) {
        submitBtn.innerHTML = "전송하기 <i class='fas fa-paper-plane'></i>";
        submitBtn.disabled = false;
      }
    }
  });
}

// ==========================================
// 5. Scroll & Animation Effects
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  // Hero Background Slider
  const slides = document.querySelectorAll('#hero-slider .slide');
  if(slides.length > 0) {
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, 6000);
  }

  // Scroll Progress Logic
  window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    const bar = document.getElementById("scroll-progress");
    if(bar) bar.style.width = scrolled + "%";
  });
});

// Stats Counter Animation
function animateStats() {
  const stats = document.querySelectorAll('.stat-value');
  stats.forEach(stat => {
    const target = parseFloat(stat.getAttribute('data-target'));
    const obj = { value: 0 };
    gsap.to(obj, {
      value: target,
      duration: 2,
      ease: "power2.out",
      onUpdate: () => {
        if(target < 1) {
          stat.innerText = obj.value.toFixed(2);
        } else {
          stat.innerText = Math.floor(obj.value).toLocaleString();
        }
      }
    });
  });
}
