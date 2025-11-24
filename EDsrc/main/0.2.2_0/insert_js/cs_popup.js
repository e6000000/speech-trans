if (document.getElementById("stframe")){
    stframeContentScript(true)
} else {
    stframeContentScript()
}

function stframeContentScript(isRemove = false){
    if(isRemove){
        const frameRemove = document.getElementById("stframe")
        if(frameRemove)
            frameRemove.remove()

        const mockFrameDivRemove = document.getElementById('stframe__mock-frame')
        if(mockFrameDivRemove)
            mockFrameDivRemove.remove()

        clearTimeout(window.st_windowInitMousePosTimer)
        delete window.st_windowInitMousePosTimer

        document.removeEventListener("mouseleave", window.st_windowMouseLeaveListener)
        delete st_windowMouseLeaveListener
        window.removeEventListener('mousemove', window.st_windowMouseMoveListener, true)
        delete window.st_windowMouseMoveListener
        window.removeEventListener('resize', window.st_windowResizeListener)
        delete window.st_windowResizeListener
        
        return
    }

    const frame = document.createElement('iframe')
    frame.setAttribute('id', "stframe")
    frame.setAttribute('allow', "microphone; autoplay")
    frame.classList.add('stframe')
    frame.src = chrome.runtime.getURL('popup.html')

    const mockFrameDiv = document.createElement('div')
    mockFrameDiv.setAttribute('id', "stframe__mock-frame")
    mockFrameDiv.classList.add('stframe__mock-frame')
    
    const resizeBtn = document.createElement('button')
    resizeBtn.classList.add('mock-frame__resize-btn')

    const moveBtn = document.createElement('button')
    moveBtn.classList.add('mock-frame__move-btn')

    window.st_windowResizeListener = function windowResizeListener(){
        fixFramePosition()
    }
    window.addEventListener('resize', window.st_windowResizeListener)

    initPopupMoveResizeListener(frame, mockFrameDiv, moveBtn, resizeBtn)

    const closeBtn = document.createElement('button')
    closeBtn.classList.add('mock-frame__close-btn')
    closeBtn.addEventListener("click", closeFrameBtnListener)

    const maximizeBtn = document.createElement('button')
    maximizeBtn.classList.add('mock-frame__maximize-btn')
    maximizeBtn.addEventListener("click", maximizeBtnListener)

    const optionsBtn = document.createElement('button')
    optionsBtn.classList.add('mock-frame__options-btn')
    optionsBtn.addEventListener("click", optionsBtnListener)


    const scrollUpBtn = document.createElement('button')
    scrollUpBtn.classList.add('mock-frame__scroll-up-btn')

    const scrollDownBtn = document.createElement('button')
    scrollDownBtn.classList.add('mock-frame__scroll-down-btn')

    initScrollListener()

    mockFrameDiv.appendChild(resizeBtn)
    mockFrameDiv.appendChild(moveBtn)
    mockFrameDiv.appendChild(closeBtn)
    mockFrameDiv.appendChild(maximizeBtn)
    mockFrameDiv.appendChild(optionsBtn)
    mockFrameDiv.appendChild(scrollUpBtn)
    mockFrameDiv.appendChild(scrollDownBtn)
    document.body.appendChild(mockFrameDiv)
    document.body.appendChild(frame)

    initSavedFramePosition()

    // Init mouseOverMockFrameListener
    let m_isIframeMouseOverOld = null
    window.st_windowMouseMoveListener = function windowMouseMoveListener(e){
        mouseOverMockFrameListener(e)
    }
    window.st_windowMouseLeaveListener = function windowMouseLeaveListener(e){
        mouseLeaveWindowListener(e)
    }
    window.st_windowInitMousePosTimer = setTimeout(()=>{
        // Set initial state when popup will be opened
        chrome.storage.local.set({isIframeMouseOver: false}).then(()=>{
            m_isIframeMouseOverOld = false
            window.addEventListener('mousemove', window.st_windowMouseMoveListener, true)
            document.addEventListener("mouseleave", window.st_windowMouseLeaveListener)
        })
    }, 300)

    /***************/

    function closeFrameBtnListener(){
        chrome.storage.local.set({isPopupActive: false})
    }

    function maximizeBtnListener(){
        chrome.storage.local.set({isPopupActive: false})
            .then( ()=>{
                setTimeout(() => {
                    chrome.storage.local.set({isPopupActive: true, popupType: "window"})
                }, 150)
            })
    }

    function optionsBtnListener(){
        window.open(chrome.runtime.getURL('options.html'))
    }

    function mouseLeaveWindowListener(e){
        if (e.clientY <= 0 || e.clientX <= 0 ||
            e.clientX >= window.innerWidth || e.clientY >= window.innerHeight){
            chrome.storage.local.set({isIframeMouseOver: false}).then(()=>{
                m_isIframeMouseOverOld = null
                mockFrameDiv.style.animation = "fadeOut 1s ease-out 2s forwards"
            })
        }
    }

    function mouseOverMockFrameListener(e){
        const isMouseOverNew = isMouseOver(e)

        // Write in storage only if the value changes
        if (isMouseOverNew !== m_isIframeMouseOverOld){
            chrome.storage.local.set({isIframeMouseOver: isMouseOverNew})
        }
  
        if (isMouseOverNew) {
            mockFrameDiv.style.animation = "initial"
        } else {
            mockFrameDiv.style.animation = "fadeOut 1s ease-out 2s forwards"
        }
        
        m_isIframeMouseOverOld = isMouseOverNew

        /****/

        function isMouseOver(e) {
            const rect = mockFrameDiv.getBoundingClientRect();
        
            const x = e.clientX;
            const y = e.clientY;
        
            if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
              // The mouse cursor is inside the div element
              return true;
            } else {
              // The mouse cursor is outside the div element
              return false;
            }
        }
    }

    function initScrollListener(){

        scrollUpBtn.addEventListener('mousedown', scrollUpBtnMouseDownListener, true);
        scrollUpBtn.addEventListener('touchstart', scrollUpBtnTouchStartListener, true);

        scrollDownBtn.addEventListener('mousedown', scrollDownBtnMouseDownListener, true);
        scrollDownBtn.addEventListener('touchstart', scrollDownBtnTouchStartListener, true);

        mockFrameDiv.addEventListener("wheel", mouseScrollListener, { passive: false });

        let scrollPressTimer = null
        const CONTINUE_SCROLL_DELAY_MS = 300

        function mouseScrollListener(event){
            event.preventDefault()
            if(event.deltaY > 0){
                scrollDownUp(true, 2)
            } else {
                scrollDownUp(false, 2)
            }

            setTimeout(()=>{
                scrollStop()
            }, CONTINUE_SCROLL_DELAY_MS/2)
        }

        function scrollDownBtnMouseDownListener(e){
            document.addEventListener('mouseup', scrollDownBtnMouseUpListener, {capture: true, once: true});
            scrollStart()
        }
        function scrollDownBtnMouseUpListener(e){
            scrollStop()
        }

        function scrollDownBtnTouchStartListener(e){
            document.addEventListener('touchend', scrollDownBtnTouchEndListener, {capture: true, once: true})
            scrollStart()
            e.preventDefault()
        }
        function scrollDownBtnTouchEndListener(e){
            if (e.touches.length ==0) {
                scrollStop()
            }
        }

        function scrollUpBtnMouseDownListener(e){
            document.addEventListener('mouseup', scrollUpBtnMouseUpListener, {capture: true, once: true});
            scrollStart(false)
        }
        function scrollUpBtnMouseUpListener(e){
            scrollStop()
        }

        function scrollUpBtnTouchStartListener(e){
            document.addEventListener('touchend', scrollUpBtnTouchEndListener, {capture: true, once: true})
            scrollStart(false)
            e.preventDefault();
        }
        function scrollUpBtnTouchEndListener(e){
            if (e.touches.length ==0) {
                scrollStop()
            }
        }

        function scrollStart(isDown = true){
            scrollDownUp(isDown)
            scrollPressTimer = setTimeout(scrollDownUp, CONTINUE_SCROLL_DELAY_MS, isDown, 3);
        }
        function scrollStop(){
            clearTimeout(scrollPressTimer)
            scrollPressTimer = null
            chrome.storage.local.set({isIframeScrollUp: 0, isIframeScrollDown: 0})
        }

        function scrollDownUp(isDown = true, scrollStepOption = 1){
            isDown ? chrome.storage.local.set({isIframeScrollDown: scrollStepOption})
                : chrome.storage.local.set({isIframeScrollUp: scrollStepOption})
        }
    }

    function initSavedFramePosition(){
    chrome.storage.local.get(null, (state) => {
        mockFrameDiv.style.top = frame.style.top = state.iframePos.top
        mockFrameDiv.style.left = frame.style.left = state.iframePos.left
        mockFrameDiv.style.height = frame.style.height = state.iframeSize.height
        mockFrameDiv.style.width = frame.style.width = state.iframeSize.width
        fixFramePosition()
        requestAnimationFrame(()=>{
            frame.style.visibility = 'visible'
            mockFrameDiv.style.visibility = 'visible'
        })
    })
    }

    function fixFramePosition(){
        var rect = mockFrameDiv.getBoundingClientRect();
        //console.log(rect.top, rect.right, rect.bottom, rect.left);
        if (rect.bottom > document.documentElement.clientHeight) {
            //console.log("need an action up!")
            if (document.documentElement.clientHeight >= mockFrameDiv.offsetHeight) {
                mockFrameDiv.style.top = frame.style.top = (document.documentElement.clientHeight - mockFrameDiv.offsetHeight) + 'px';
            }
            else {
                mockFrameDiv.style.height = frame.style.height = document.documentElement.clientHeight + 'px';
                mockFrameDiv.style.top = frame.style.top = 0 + 'px';
            }
        }
        if (rect.right > document.documentElement.clientWidth) {
        //console.log("need an action left!")
            if (document.documentElement.clientWidth >= mockFrameDiv.offsetWidth) {
                mockFrameDiv.style.left = frame.style.left = (document.documentElement.clientWidth - mockFrameDiv.offsetWidth) + 'px';
            }
            else {
                mockFrameDiv.style.width = frame.style.width = document.documentElement.clientWidth + 'px';
                mockFrameDiv.style.left = frame.style.left = 0 + 'px';
            }
        }
        if (rect.left < 0) {
            //console.log("need an action right!")
            mockFrameDiv.style.left = frame.style.left = 0 + 'px';
        }
        if (rect.top < 0) {
            //console.log("need an action down!")
            mockFrameDiv.style.top = frame.style.top = 0 + 'px';
        }
    }

    function initPopupMoveResizeListener(frame, mockFrameDiv, moveBtn, resizeBtn) {
        let isMoving = false
        let isResizing = false
        let clickOffset = {x: 0, y: 0}

        moveBtn.addEventListener('mousedown', moveOnMouseDownListener, true);
        function moveOnMouseDownListener(e) {
            document.addEventListener('mouseup', onMouseUpListener, {capture: true, once: true})
            moveOnDown(e)
        }
        moveBtn.addEventListener('touchstart', moveOnTouchDownListener, true);
        function moveOnTouchDownListener(e) {
            document.addEventListener('touchend', onTouchEndListener, {capture: true, once: true})
            moveOnDown(e.touches[0]);
            e.preventDefault();
        }     
        function moveOnDown(e) {
            isMoving = true;
            clickOffset = {
                x: mockFrameDiv.offsetLeft - e.clientX,
                y: mockFrameDiv.offsetTop - e.clientY
            }
            document.addEventListener('mousemove', mouseFrameMoveListener, true)
            document.addEventListener('touchmove', touchFrameMoveListener, true)
        }

        resizeBtn.addEventListener('mousedown', resizeOnMouseDownListener, true);
        function resizeOnMouseDownListener(e) {
            document.addEventListener('mouseup', onMouseUpListener, {capture: true, once: true})
            resizeOnDown(e)
        }
        resizeBtn.addEventListener('touchstart', resizeOnTouchDownListener, true)
            function resizeOnTouchDownListener(e) {
                document.addEventListener('touchend', onTouchEndListener, {capture: true, once: true})
                resizeOnDown(e.touches[0]);
                e.preventDefault();
        }
        function resizeOnDown(e) {
            isResizing = true;
            document.addEventListener('mousemove', mouseFrameResizeListener, true)
            document.addEventListener('touchmove', touchFrameResizeListener, true)
        }


        function mouseFrameMoveListener(event) {
            event.preventDefault();
            frameMove(event)
        }
        function touchFrameMoveListener(e) {
            frameMove(e.touches[0]);		
        }
        function frameMove(event) {
            setFramePosition(event.clientX + clickOffset.x, event.clientY + clickOffset.y)
        }
        function setFramePosition(newOffsetLeft, newOffsetTop) {
            if (newOffsetLeft > 0){
                if ((newOffsetLeft + mockFrameDiv.offsetWidth) < document.documentElement.clientWidth) {
                    mockFrameDiv.style.left = frame.style.left = newOffsetLeft + 'px';
                }
                else {
                    mockFrameDiv.style.left = frame.style.left = (document.documentElement.clientWidth - mockFrameDiv.offsetWidth) + 'px';
                }
            }
            else {
                mockFrameDiv.style.left = frame.style.left = 0 + 'px';
            }

            if (newOffsetTop > 0){
                if ((newOffsetTop + mockFrameDiv.offsetHeight) < document.documentElement.clientHeight) {
                    mockFrameDiv.style.top = frame.style.top = newOffsetTop + 'px';
                }
                else {
                    mockFrameDiv.style.top = frame.style.top = (document.documentElement.clientHeight - mockFrameDiv.offsetHeight) + 'px';
                }
            }
            else {
                mockFrameDiv.style.top = frame.style.top = 0 + 'px';
            }
        }

        function mouseFrameResizeListener(event) {
            event.preventDefault();
            frameResize(event)
        }
        function touchFrameResizeListener(e) {
            frameResize(e.touches[0]);		
        }
        function frameResize(event) {
            setFrameSize(event.clientX, event.clientY)
        }
        function setFrameSize(newOffsetRight, newOffsetBottom) {
            if (newOffsetRight < document.documentElement.clientWidth){
                mockFrameDiv.style.width = frame.style.width = newOffsetRight - mockFrameDiv.offsetLeft + 'px';
            }
            else {
                mockFrameDiv.style.width = frame.style.width = document.documentElement.clientWidth - mockFrameDiv.offsetLeft + 'px';
            }

            if (newOffsetBottom < document.documentElement.clientHeight){
                mockFrameDiv.style.height = frame.style.height = newOffsetBottom - mockFrameDiv.offsetTop + 'px';
            }
            else {
                mockFrameDiv.style.height = frame.style.height = document.documentElement.clientHeight - mockFrameDiv.offsetTop + 'px';
            }
        }

        function onMouseUpListener(e){
            onUp(e)
        }

        function onTouchEndListener(e) {
            if (e.touches.length ==0) onUp(e.changedTouches[0]);
        }

        function onUp(e){
            if (isMoving){
                chrome.storage.local.set( {iframePos: {left: frame.style.left, top: frame.style.top}} )
                //.then(()=> console.log(`isMoving: ${frame.style.left} - ${frame.style.top}`))
                isMoving = false;
                document.removeEventListener('mousemove', mouseFrameMoveListener, true)
                document.removeEventListener('touchmove', touchFrameMoveListener, true)
            }
            if(isResizing){
                chrome.storage.local.set( {iframeSize: {width: frame.style.width, height: frame.style.height}} )
                //.then(()=> console.log(`isResizing: ${frame.style.width} - ${frame.style.height}`))
                isResizing = false;
                document.removeEventListener('mousemove', mouseFrameResizeListener, true)
                document.removeEventListener('touchmove', touchFrameResizeListener, true)
            }
        }
    }
}