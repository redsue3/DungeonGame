@echo off
rem 모션 에디터: 개발 서버를 켜고 브라우저로 엽니다. 창을 닫으면 서버도 꺼집니다.
cd /d "%~dp0"
start "" http://localhost:5173/editor/motion.html
node tools\serve.mjs 5173
