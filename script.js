document.addEventListener('DOMContentLoaded', () => {
    // --- DOM 요소 ---
    const chatBox = document.getElementById('chat-box');
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const newChatBtn = document.getElementById('new-chat-btn');
    const regionDropdown = document.getElementById('region-dropdown');
    const sidebar = document.querySelector('.sidebar');

    // 팝업 요소
    const policyPopup = document.getElementById('policy-popup');
    const popupCloseBtn = document.getElementById('popup-close-btn');
    const popupTitle = document.getElementById('popup-title');
    const popupSummary = document.getElementById('popup-summary');
    const popupDetails = document.getElementById('popup-details');
    const popupChatForm = document.querySelector('.popup-chat-form');
    const popupChatInput = document.querySelector('.popup-chat-input');
    const popupChatMessages = document.querySelector('.popup-chat-messages');

    const savedPoliciesList = document.getElementById('saved-policies-list');
    const savePolicyBtn = document.getElementById('save-policy-btn');
    const deletePolicyBtn = document.getElementById('delete-policy-btn');

    const applyPolicyBtn = document.getElementById('apply-policy-btn');
    const policyDetailsView = document.querySelector('.policy-details-view');
    const applicationSupportView = document.querySelector('.application-support-view');
    const backToDetailsBtn = document.querySelector('.back-to-details-btn');
    const applicationLink = document.getElementById('application-link');
    const requiredDocumentsList = document.getElementById('required-documents-list');
    const applicationChatForm = document.getElementById('application-chat-form');
    const applicationChatInput = document.getElementById('application-chat-input');
    const applicationChatMessages = document.getElementById('application-chat-messages');
    const applicationMethodContent = document.getElementById('application-method-content');
    const startComparisonBtn = document.getElementById('start-comparison-btn');
    const comparisonActionFooter = document.getElementById('comparison-action-footer');
    const executeComparisonBtn = document.getElementById('execute-comparison-btn');
    const cancelComparisonBtn = document.getElementById('cancel-comparison-btn');
    const comparisonPopup = document.getElementById('comparison-popup');
    const comparisonCloseBtn = document.getElementById('comparison-close-btn');
    const comparisonTableContainer = document.getElementById('comparison-table-container');
    const aiCommentary = document.getElementById('ai-commentary');

    const showAllPoliciesBtn = document.getElementById('show-all-policies-btn');
    const allPoliciesView = document.getElementById('all-policies-view');
    const allPoliciesCloseBtn = document.getElementById('all-policies-close-btn');
    const allPoliciesGrid = document.getElementById('all-policies-grid');
    const allPoliciesPagination = document.getElementById('all-policies-pagination');
    const policySearchInput = document.getElementById('policy-search-input');
    const allPoliciesBackBtn = document.getElementById('all-policies-back-btn');


    // --- 상태 관리 ---
    const API_URL = 'http://127.0.0.1:5000/chat';
    const POLICY_DETAILS_API_URL = 'http://127.0.0.1:5000/chat_policy_details';
    const COMPARE_POLICIES_API_URL = 'http://127.0.0.1:5000/compare_policies';
    const GET_ALL_POLICIES_API_URL = 'http://127.0.0.1:5000/get_all_policies';
    const APP_SUPPORT_API_URL = 'http://127.0.0.1:5000/chat_application_support';
    let savedPolicies = [];
    let currentPolicyInPopup = null;
    let currentPolicyDetails = null;
    let isComparisonMode = false;
    
    let allPolicies = []; 
    let currentPolicyView = [];
    let currentPage = 1;
    const itemsPerPage = 12;
// ######################################################################
// ### 추가된 부분: 신청 마감 확인 헬퍼 함수 ###
// ######################################################################
/**
 * 신청 기간 문자열을 분석하여 마감 여부를 반환합니다.
 * @param {string} details - 정책 상세 내용 전체 텍스트
 * @returns {'open' | 'closed' | 'always'} - 'open': 신청 가능, 'closed': 신청 마감, 'always': 상시 신청
 */
function checkApplicationStatus(details) {
    if (!details) return 'open';
        const periodMatch = details.match(/신청\s*기간\s*:\s*([^\n]+)/i);
        if (!periodMatch || !periodMatch[1]) return 'open';
        const periodString = periodMatch[1].trim();
        
        const dates = periodString.split(/~|–|-/);
        if (dates.length < 2) return 'open';
        const endDateStr = dates[dates.length - 1].trim().replace(/\D/g, '');
        if (endDateStr.length !== 6 && endDateStr.length !== 8) return 'open';
        try {
            let year, month, day;
            if (endDateStr.length === 6) { year = parseInt('20' + endDateStr.substring(0, 2)); month = parseInt(endDateStr.substring(2, 4)) - 1; day = parseInt(endDateStr.substring(4, 6)); }
            else { year = parseInt(endDateStr.substring(0, 4)); month = parseInt(endDateStr.substring(4, 6)) - 1; day = parseInt(endDateStr.substring(6, 8)); }
            const endDate = new Date(year, month, day);
            if (isNaN(endDate.getTime()) || endDate.getDate() !== day || endDate.getMonth() !== month || (endDateStr.length === 6 && endDate.getFullYear() !== year) || (endDateStr.length === 8 && endDate.getFullYear() !== year) ) { console.warn("잘못된 날짜 형식:", periodString); return 'open'; }
            endDate.setHours(23, 59, 59, 999);
            const today = new Date();
            return endDate < today ? 'closed' : 'open';
        } catch (e) { console.error("날짜 파싱 오류:", periodString, e); return 'open'; }
    }
// ######################################################################

    // --- 핵심 함수 ---
    const initializeApp = () => {
        savedPolicies = JSON.parse(localStorage.getItem('savedPolicies')) || [];
        renderSavedPolicies();

        // 이벤트 리스너 추가
        chatForm.addEventListener('submit', handleFormSubmit);
        newChatBtn.addEventListener('click', () => { chatBox.innerHTML = ''; });
        popupCloseBtn.addEventListener('click', closePolicyPopup);
        policyPopup.addEventListener('click', (e) => { if (e.target === policyPopup) closePolicyPopup(); });
        popupChatForm.addEventListener('submit', handlePopupChatSubmit);
        savePolicyBtn.addEventListener('click', () => { if (currentPolicyInPopup) savePolicy(currentPolicyInPopup); });
        deletePolicyBtn.addEventListener('click', () => { if (currentPolicyInPopup) deletePolicy(currentPolicyInPopup); });
        userInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleFormSubmit(e); } });

        startComparisonBtn.addEventListener('click', toggleComparisonMode);
        cancelComparisonBtn.addEventListener('click', toggleComparisonMode);
        executeComparisonBtn.addEventListener('click', executeComparison);
        comparisonCloseBtn.addEventListener('click', () => { comparisonPopup.style.display = 'none'; });

        showAllPoliciesBtn.addEventListener('click', openAllPoliciesView);
        allPoliciesCloseBtn.addEventListener('click', closeAllPoliciesView);
        policySearchInput.addEventListener('input', handleSearch);
        applyPolicyBtn.addEventListener('click', switchToApplicationView);
        backToDetailsBtn.addEventListener('click', switchToDetailsView);
        applicationChatForm.addEventListener('submit', handleApplicationChatSubmit);
        allPoliciesBackBtn.addEventListener('click', () => {
            policySearchInput.value = '';
            handleSearch();
        });
    };

    // ######################################################################
    // ### 수정된 부분: 생략되었던 함수 내용 전체 복구 ###
    // ######################################################################
    const handleFormSubmit = (e) => { e.preventDefault(); const question = userInput.value.trim(); if (!question) return; addMessage('user', question); userInput.value = ''; userInput.focus(); sendMessageToServer(question); };
    
    const sendMessageToServer = async (question) => { 
        toggleInput(true); 
        addMessage('loading', ''); 
        try { 
            const selectedRegion = regionDropdown.value; 
            const response = await fetch(API_URL, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ question: question, chat_history: [], region: selectedRegion }), 
            }); 
            if (!response.ok) throw new Error(`서버 오류: ${response.statusText}`); 
            const data = await response.json(); 
            document.getElementById('loading-indicator')?.remove(); 
            addMessage('bot', data); 
        } catch (error) { 
            console.error('응답 가져오기 오류:', error); 
            document.getElementById('loading-indicator')?.remove(); 
            addMessage('bot', { answer: "죄송합니다, 서버와 통신하는 중 오류가 발생했습니다.", policies: [] }); 
        } finally { 
            toggleInput(false); 
        } 
    };

    const addMessage = (role, content) => { 
        const messageElement = document.createElement('div'); 
        messageElement.classList.add('chat-message'); 
        if (role === 'user') { 
            messageElement.classList.add('user-message'); 
            messageElement.textContent = content; 
        } else if (role === 'bot') { 
            messageElement.classList.add('bot-message'); 
            renderBotResponse(messageElement, content); 
        } else if (role === 'loading') { 
            messageElement.classList.add('loading-indicator'); 
            messageElement.id = 'loading-indicator'; 
            messageElement.innerHTML = `<i class="fas fa-spinner fa-spin"></i> 답변 생성 중...`; 
        } 
        chatBox.appendChild(messageElement); 
        chatBox.scrollTop = chatBox.scrollHeight; 
    };

    const renderBotResponse = (container, responseData) => {
        const answerText = document.createElement('p');
        answerText.textContent = responseData.answer;
        container.appendChild(answerText);
        if (responseData.policies && responseData.policies.length > 0) {
            const cardContainer = document.createElement('div');
            cardContainer.className = 'policy-card-container';
            responseData.policies.forEach(policy => {
                const card = document.createElement('div');
                card.className = 'policy-card';
                card.addEventListener('click', () => openPolicyPopup(policy));
    
                // '모든 정책 보기'와 동일한 상태 배지 로직 추가
                const status = checkApplicationStatus(policy.details);
                let statusBadgeHTML = '';
                if (status === 'closed') {
                    statusBadgeHTML = '<span class="status-badge closed">신청 마감</span>';
                } else if (status === 'always') {
                    statusBadgeHTML = '<span class="status-badge always">상시</span>';
                }
    
                const tags = (Array.isArray(policy.tags) ? policy.tags : (policy.tags ? [policy.tags] : []))
                            .map(tag => `<span class="policy-tag">${tag}</span>`).join('');
                
                // card.innerHTML에 statusBadgeHTML 변수 삽입
                card.innerHTML = `
                    ${statusBadgeHTML}
                    <div class="policy-tags">${tags}</div>
                    <h3 class="policy-title">${policy.title}</h3>
                    <p class="policy-location">${policy.location || '정보 없음'}</p>
                `;
                cardContainer.appendChild(card);
            });
            container.appendChild(cardContainer);
        }
    };

    const toggleInput = (disabled) => { userInput.disabled = disabled; sendBtn.disabled = disabled; };

    const renderSavedPolicies = () => { 
        savedPoliciesList.innerHTML = ''; 
        savedPolicies.forEach(policy => { 
            const policyItem = document.createElement('div'); 
            policyItem.className = 'saved-policy-item'; 
            policyItem.title = policy.title; 
            if (isComparisonMode) { 
                policyItem.classList.add('comparison-mode'); 
                policyItem.innerHTML = ` <input type="checkbox" data-policy-title="${policy.title}"> <span class="policy-title-text">${policy.title}</span> `; 
                policyItem.querySelector('input').addEventListener('change', updateComparisonButton); 
            } else { 
                policyItem.textContent = policy.title; 
                policyItem.addEventListener('click', () => openPolicyPopup(policy)); 
            } 
            savedPoliciesList.appendChild(policyItem); 
        }); 
    };

    const savePolicy = (policyToSave) => { 
        if (!savedPolicies.some(p => p.title === policyToSave.title)) { 
            savedPolicies.push(policyToSave); 
            localStorage.setItem('savedPolicies', JSON.stringify(savedPolicies)); 
            renderSavedPolicies(); 
            alert(`'${policyToSave.title}' 정책이 저장되었습니다.`); 
            deletePolicyBtn.style.display = 'inline-block'; 
            savePolicyBtn.style.display = 'none'; 
        } else { 
            alert('이미 저장된 정책입니다.'); 
        } 
    };

    const deletePolicy = (policyToDelete) => { 
        const index = savedPolicies.findIndex(p => p.title === policyToDelete.title); 
        if (index > -1) { 
            savedPolicies.splice(index, 1); 
            localStorage.setItem('savedPolicies', JSON.stringify(savedPolicies)); 
            renderSavedPolicies(); 
            alert(`'${policyToDelete.title}' 정책이 저장 목록에서 삭제되었습니다.`); 
            savePolicyBtn.style.display = 'inline-block'; 
            deletePolicyBtn.style.display = 'none'; 
        } else { 
            alert('저장되지 않은 정책입니다.'); 
        } 
    };

    const openPolicyPopup = (policy) => { 
        if (!policy) return; 
        currentPolicyInPopup = policy; 
        currentPolicyDetails = policy.details; 
        const isSaved = savedPolicies.some(p => p.title === policy.title); 
        if (isSaved) { 
            savePolicyBtn.style.display = 'none'; 
            deletePolicyBtn.style.display = 'inline-block'; 
        } else { 
            savePolicyBtn.style.display = 'inline-block'; 
            deletePolicyBtn.style.display = 'none'; 
        }

        policyDetailsView.style.display = 'block'; 
        applicationSupportView.style.display = 'none';

        popupChatMessages.innerHTML = ` <div class="bot-message"> <p>이 정책에 대해 궁금한 점을 질문해주세요. 예를 들어, "신청 자격이 어떻게 되나요?"</p> </div> `; 
        popupTitle.textContent = policy.title; 
        popupSummary.textContent = policy.summary; 
        popupDetails.innerHTML = marked.parse(policy.details || ''); 
        policyPopup.style.display = 'flex'; 
    };

    const closePolicyPopup = () => { 
        policyPopup.style.display = 'none'; 
        currentPolicyInPopup = null; 
        currentPolicyDetails = null;
        switchToDetailsView(); 
    };

    const handlePopupChatSubmit = (e) => { 
        e.preventDefault(); 
        const question = popupChatInput.value.trim(); 
        if (!question) return; 
        displayPopupMessage('user', question, popupChatMessages);        popupChatInput.value = ''; 
        sendMessageForPolicyDetails(question); 
    };

    const sendMessageForPolicyDetails = async (question) => { 
        displayPopupMessage('loading', '', popupChatMessages);        
        try { 
            const response = await fetch(POLICY_DETAILS_API_URL, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ question: question, policy_details: currentPolicyDetails }), 
            }); 
            if (!response.ok) throw new Error('서버 응답 오류'); 
            const data = await response.json(); 
            policyDetailsView.querySelector('#details-loading-indicator')?.remove();
            displayPopupMessage('bot', data.answer, popupChatMessages); 
        } catch (error) { 
            console.error('팝업 채팅 응답 오류:', error); 
            policyDetailsView.querySelector('#details-loading-indicator')?.remove();
            displayPopupMessage('bot', '죄송합니다. 답변을 생성하는 중 오류가 발생했습니다.', popupChatMessages);
        } 
    };

    const displayPopupMessage = (role, content, messageContainer) => {
        if (!messageContainer) return; // 컨테이너 없으면 중단
        const messageElement = document.createElement('div');
        let loadingIndicatorId = ''; // 로딩 인디케이터 구분을 위한 ID

        if (messageContainer === popupChatMessages) { // 상세 정보 챗봇
            loadingIndicatorId = 'details-loading-indicator';
        } else if (messageContainer === applicationChatMessages) { // 신청 지원 챗봇
            loadingIndicatorId = 'app-support-loading-indicator';
        }

        if (role === 'user') {
            messageElement.className = 'user-message';
            messageElement.style.cssText = 'align-self: flex-end; background-color: var(--user-msg-bg); margin: 5px; max-width: 90%; padding: 0.5rem; border-radius: 8px; font-size: var(--font-size-small); color: var(--text-primary); box-shadow: none;'; // 스타일 직접 지정
        } else if (role === 'bot') {
            messageElement.className = 'bot-message';
        } else if (role === 'loading') {
            if (loadingIndicatorId) messageElement.id = loadingIndicatorId; // ID 부여
            messageElement.className = 'loading-indicator';
            messageElement.innerHTML = `<i class="fas fa-spinner fa-spin"></i>`;
            messageElement.style.alignSelf = 'flex-start';
        }
        messageElement.textContent = content;
        messageContainer.appendChild(messageElement);
        messageContainer.scrollTop = messageContainer.scrollHeight;
    };

    const toggleComparisonMode = () => { 
        isComparisonMode = !isComparisonMode; 
        renderSavedPolicies(); 
        comparisonActionFooter.style.display = isComparisonMode ? 'flex' : 'none'; 
        if (!isComparisonMode) { 
            updateComparisonButton(); 
        } 
    };

    const updateComparisonButton = () => { 
        const checkedBoxes = savedPoliciesList.querySelectorAll('input[type="checkbox"]:checked'); 
        executeComparisonBtn.disabled = checkedBoxes.length < 2; 
    };

    const executeComparison = async () => { 
        const checkedBoxes = Array.from(savedPoliciesList.querySelectorAll('input[type="checkbox"]:checked')); 
        const selectedPolicyTitles = checkedBoxes.map(cb => cb.dataset.policyTitle); 
        const policiesToCompare = savedPolicies.filter(p => selectedPolicyTitles.includes(p.title)); 
        if (policiesToCompare.length < 2) { alert('비교할 정책을 2개 이상 선택해주세요.'); return; } 
        comparisonTableContainer.innerHTML = ''; 
        aiCommentary.innerHTML = `<p class="loading-indicator"><i class="fas fa-spinner fa-spin"></i> AI가 정책들을 비교하며 총평을 생성하고 있습니다...</p>`; 
        comparisonPopup.style.display = 'flex'; 
        displayComparisonResult(policiesToCompare); 
        toggleComparisonMode(); 
        try { 
            const response = await fetch(COMPARE_POLICIES_API_URL, { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ policies: policiesToCompare }) 
            }); 
            if (!response.ok) throw new Error('AI 총평 생성 실패'); 
            const data = await response.json(); 
            aiCommentary.innerHTML = `<p>${data.commentary}</p>`; 
        } catch (error) { 
            console.error('AI 총평 요청 오류:', error); 
            aiCommentary.innerHTML = `<p>AI 총평을 생성하는 데 실패했습니다.</p>`; 
        } 
    };

    const displayComparisonResult = (policies) => { 
        const table = document.createElement('table'); 
        table.className = 'comparison-table'; 
        const headerRow = table.insertRow(); 
        const thItem = document.createElement('th'); 
        thItem.textContent = '항목'; 
        headerRow.appendChild(thItem); 
        policies.forEach(p => { const th = document.createElement('th'); th.textContent = p.title; headerRow.appendChild(th); }); 
        const rows = ['요약', '지원내용', '신청기간', '핵심키워드', '지원규모']; 
        rows.forEach(key => { 
            const row = table.insertRow(); 
            row.insertCell().textContent = key; 
            policies.forEach(p => { 
                let value = '정보 없음'; 
                if (key === '요약') { value = p.summary || '정보 없음'; } 
                else { 
                    const detailText = p.details || ''; 
                    const match = detailText.match(new RegExp(`${key}:\\s*([^\n]*)`)); 
                    if (match && match[1]) { value = match[1].trim(); } 
                } 
                row.insertCell().textContent = value; 
            }); 
        }); 
        comparisonTableContainer.appendChild(table); 
    };
    // ######################################################################


    async function fetchAllPolicies() {
        if (allPolicies.length > 0) return;
        try {
            const response = await fetch(GET_ALL_POLICIES_API_URL);
            if (!response.ok) throw new Error('데이터를 불러오는 데 실패했습니다.');
            allPolicies = await response.json();
            currentPolicyView = [...allPolicies];
        } catch (error) {
            console.error('모든 정책 데이터 로딩 오류:', error);
            allPoliciesGrid.innerHTML = `<p style="color: var(--text-secondary);">정책을 불러오는 중 오류가 발생했습니다.</p>`;
        }
    }

    async function openAllPoliciesView() {
        sidebar.classList.add('all-policies-mode');
        allPoliciesView.style.display = 'flex';
        await fetchAllPolicies();
        renderAllPolicies(currentPolicyView, 1);
        setupPagination(currentPolicyView);
    }

    function closeAllPoliciesView() {
        sidebar.classList.remove('all-policies-mode');
        allPoliciesView.style.display = 'none';
        policySearchInput.value = '';
        handleSearch();
    }
    
    function renderAllPolicies(policies, page) {
        allPoliciesGrid.innerHTML = '';
        currentPage = page;
        const start = (page - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const paginatedItems = policies.slice(start, end);

        if (paginatedItems.length === 0) {
            allPoliciesGrid.innerHTML = `<p style="color: var(--text-secondary);">표시할 정책이 없습니다.</p>`;
            return;
        }

        paginatedItems.forEach(policy => {
            const card = document.createElement('div');
            card.className = 'policy-card';
            card.addEventListener('click', () => openPolicyPopup(policy));
            const status = checkApplicationStatus(policy.details);
            let statusBadgeHTML = '';
            if (status === 'closed') {
                statusBadgeHTML = '<span class="status-badge closed">신청 마감</span>';
            } else if (status === 'always') {
                statusBadgeHTML = '<span class="status-badge always">상시</span>';
            }
            const tags = Array.isArray(policy.tags) ? policy.tags : (policy.tags ? [policy.tags] : []);
            const tagsHTML = tags.map(tag => `<span class="policy-tag">${tag}</span>`).join('');

            card.innerHTML = `
                ${statusBadgeHTML}
                <div class="policy-tags">${tagsHTML}</div>
                <h3 class="policy-title">${policy.title}</h3>
                <p style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 0.5rem;">${policy.summary}</p>
                <p class="policy-location">${policy.location}</p>
            `;
            allPoliciesGrid.appendChild(card);
        });
    }

    function setupPagination(policies) {
        allPoliciesPagination.innerHTML = ''; // 기존 버튼 삭제
        const pageCount = Math.ceil(policies.length / itemsPerPage);
        if (pageCount <= 1) return; // 페이지가 1개 이하면 버튼 생성 안 함

        const pagesToShow = 2; // 현재 페이지 기준 앞뒤로 보여줄 페이지 수

        // '이전' 버튼 생성
        const prevBtn = document.createElement('button');
        prevBtn.innerHTML = '&lt; 이전';
        prevBtn.disabled = currentPage === 1;
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                renderAllPolicies(policies, currentPage - 1);
                setupPagination(policies);
            }
        });
        allPoliciesPagination.appendChild(prevBtn);

        // 첫 페이지 버튼 (항상 표시)
        if (currentPage > pagesToShow + 1) {
            createPageButton(1, policies);
            if (currentPage > pagesToShow + 2) {
                addEllipsis();
            }
        }


        // 중간 페이지 버튼들
        const startPage = Math.max(1, currentPage - pagesToShow);
        const endPage = Math.min(pageCount, currentPage + pagesToShow);

        for (let i = startPage; i <= endPage; i++) {
            // 첫 페이지/마지막 페이지 중복 방지 (위/아래에서 이미 생성한 경우)
            if (i === 1 && currentPage > pagesToShow + 1) continue;
            if (i === pageCount && currentPage < pageCount - pagesToShow) continue;
            createPageButton(i, policies);
        }

        // 마지막 페이지 버튼 (항상 표시)
        if (currentPage < pageCount - pagesToShow) {
            if (currentPage < pageCount - pagesToShow - 1) {
                addEllipsis();
            }
            createPageButton(pageCount, policies);
        }

        // '다음' 버튼 생성
        const nextBtn = document.createElement('button');
        nextBtn.innerHTML = '다음 &gt;';
        nextBtn.disabled = currentPage === pageCount;
        nextBtn.addEventListener('click', () => {
            if (currentPage < pageCount) {
                renderAllPolicies(policies, currentPage + 1);
                setupPagination(policies);
            }
        });
        allPoliciesPagination.appendChild(nextBtn);
    }

    /**
     * 페이지 번호 버튼을 생성하는 헬퍼 함수
     */
    function createPageButton(pageNumber, policies) {
        const btn = document.createElement('button');
        btn.innerText = pageNumber;
        if (pageNumber === currentPage) {
            btn.classList.add('active');
            btn.disabled = true; // 현재 페이지는 클릭 비활성화
        }
        btn.addEventListener('click', () => {
            renderAllPolicies(policies, pageNumber);
            setupPagination(policies);
        });
        allPoliciesPagination.appendChild(btn);
    }

    /**
     * 생략 부호(...)를 추가하는 헬퍼 함수
     */
    function addEllipsis() {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'ellipsis';
        ellipsis.textContent = '...';
        allPoliciesPagination.appendChild(ellipsis);
    }

    function handleSearch() {
        const searchTerm = policySearchInput.value.toLowerCase();
        
        if (searchTerm) {
            currentPolicyView = allPolicies.filter(policy => 
                policy.title.toLowerCase().includes(searchTerm) || 
                policy.summary.toLowerCase().includes(searchTerm)
            );
            allPoliciesBackBtn.style.display = 'flex';
        } else {
            currentPolicyView = [...allPolicies];
            allPoliciesBackBtn.style.display = 'none';
        }

        renderAllPolicies(currentPolicyView, 1);
        setupPagination(currentPolicyView);
    }
    /**
     * 팝업창을 '신청 지원' 뷰로 전환합니다.
     */
    function switchToApplicationView() {
        if (!currentPolicyInPopup) return;
        policyDetailsView.style.display = 'none';
        applicationSupportView.style.display = 'block';
        const details = currentPolicyInPopup.details || '';

        // ######################################################################
        // ### 수정된 부분: '신청 방법' 추출 (한 줄만 가져오도록 수정) ###
        // ######################################################################
        // 1. 신청 방법 추출 및 설정 (한 줄 지원)
        const methodMatch = details.match(/신청\s*방법\s*:\s*([^\n]+)/i);
        if (methodMatch && methodMatch[1] && methodMatch[1].trim() && methodMatch[1].trim() !== '-' && methodMatch[1].trim().toLowerCase() !== '없음') {
            // 한 줄 텍스트이므로 <p> 태그 안에 바로 텍스트 삽입
            applicationMethodContent.innerHTML = `<p>${methodMatch[1].trim()}</p>`;
        } else {
            applicationMethodContent.innerHTML = '<p>상세 내용에서 신청 방법을 찾을 수 없거나 명시되지 않았습니다.</p>';
        }
        // ######################################################################

        // 2. 필요 서류 목록 추출 및 설정
        const docsMatch = details.match(/제출서류:\s*([^\n]+)/);
        requiredDocumentsList.innerHTML = '';
        if (docsMatch && docsMatch[1] && docsMatch[1].trim() !== '없음') {
            const documents = docsMatch[1].split(',').map(doc => doc.trim());
            documents.forEach(doc => { const li = document.createElement('li'); li.textContent = doc; requiredDocumentsList.appendChild(li); });
        } else {
            const li = document.createElement('li'); li.textContent = '별도로 명시된 제출 서류가 없습니다.'; requiredDocumentsList.appendChild(li);
        }

        // 3. 신청 페이지 링크 추출 및 설정 (기존 로직 유지)
        const urlMatch = details.match(/신청\s*URL\s*:\s*(https?:\/\/[^\s]+)/i);
        if (urlMatch && urlMatch[1]) {
            applicationLink.href = urlMatch[1];
            applicationLink.style.display = 'inline-block';
        } else {
            applicationLink.style.display = 'none';
        }
        
        // 신청 지원 챗봇 초기화
        applicationChatMessages.innerHTML = `<div class="bot-message"><p>신청 서류나 작성 방법에 대해 궁금한 점을 물어보세요!</p></div>`;
    }

    /**
     * 팝업창을 다시 '상세 정보' 뷰로 되돌립니다.
     */
    function switchToDetailsView() {
        policyDetailsView.style.display = 'block';
        applicationSupportView.style.display = 'none';
    };

    /**
     * 신청 지원 챗봇의 폼 제출을 처리합니다.
     */
    const handleApplicationChatSubmit = (e) => {
        e.preventDefault();
        const question = applicationChatInput.value.trim();
        if (!question) return;
        displayPopupMessage('user', question, applicationChatMessages);
        applicationChatInput.value = '';
        sendMessageForApplicationSupport(question);
    };

    /**
     * 신청 지원 챗봇의 메시지를 서버로 전송합니다.
     */
    const sendMessageForApplicationSupport = async (question) => {
        displayPopupMessage('loading', '', applicationChatMessages);
        try {
            const response = await fetch(APP_SUPPORT_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: question,
                    policy_details: currentPolicyInPopup.details // 현재 팝업 정책의 상세 내용을 컨텍스트로 전송
                }),
            });
            if (!response.ok) throw new Error('서버 응답 오류');
            const data = await response.json();
            applicationSupportView.querySelector('#popup-loading-indicator')?.remove();
            displayPopupMessage('bot', data.answer, applicationChatMessages);
        } catch (error) {
            console.error('신청 지원 챗봇 응답 오류:', error);
            applicationSupportView.querySelector('#popup-loading-indicator')?.remove();
            displayPopupMessage('bot', '죄송합니다. 답변을 생성하는 중 오류가 발생했습니다.', applicationChatMessages);
        }
    };
    // ######################################################################

    // --- 앱 시작 ---
    initializeApp();
});