; SPDX-License-Identifier: GPL-3.0-or-later
; Bộ cài HOLO POS - cài theo người dùng (không cần quyền Administrator)
; Build: makensis /DVERSION=2.0.11 /DSRCDIR=..\release\PosHoloAI /DOUTFILE=..\release\PosHoloAI-2.0.11-Setup.exe PosHoloAI.nsi
Unicode true
ManifestDPIAware true
RequestExecutionLevel user
SetCompressor /SOLID lzma

!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!ifndef SRCDIR
  !define SRCDIR "..\release\PosHoloAI"
!endif
!ifndef OUTFILE
  !define OUTFILE "..\release\PosHoloAI-${VERSION}-Setup.exe"
!endif
!define APPNAME "HOLO POS"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PosHoloAI"

Name "${APPNAME} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\PosHoloAI"
InstallDirRegKey HKCU "Software\PosHoloAI" "InstallDir"
BrandingText "${APPNAME} ${VERSION} - GPL-3.0-or-later"

!include "MUI2.nsh"
!include "LogicLib.nsh"
!define MUI_ICON "..\launcher\assets\app.ico"
!define MUI_UNICON "..\launcher\assets\app.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\PosHoloAI.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở HOLO POS"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${SRCDIR}\LICENSE.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "LegalCopyright" "GPL-3.0-or-later"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "FileDescription" "Bo cai ${APPNAME}"

Function .onInit
  ; Nếu ứng dụng đang chạy thì yêu cầu thoát trước (dữ liệu nằm ngoài thư mục cài, không bị ghi đè)
  FindWindow $0 "" "HOLO POS"
  ${If} $0 = 0
    FindWindow $0 "" "POS HoloAI" ; bản cũ trước khi đổi tên
  ${EndIf}
  ${If} $0 <> 0
    MessageBox MB_OK|MB_ICONEXCLAMATION "HOLO POS đang chạy. Hãy thoát ứng dụng (chuột phải biểu tượng ở khay hệ thống > Thoát) rồi chạy lại bộ cài."
    Abort
  ${EndIf}
FunctionEnd

Section "Install"
  SetOutPath "$INSTDIR"
  ; Xóa bản cũ (chỉ thư mục chương trình; dữ liệu ở %LOCALAPPDATA%\PosHoloAI\data được giữ nguyên)
  RMDir /r "$INSTDIR\web"
  RMDir /r "$INSTDIR\server"
  RMDir /r "$INSTDIR\runtime"
  File /r "${SRCDIR}\*.*"
  WriteRegStr HKCU "Software\PosHoloAI" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  ; Bỏ lối tắt của tên cũ (POS HoloAI) khi cập nhật lên bản đã đổi tên
  Delete "$DESKTOP\POS HoloAI.lnk"
  RMDir /r "$SMPROGRAMS\POS HoloAI"
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\PosHoloAI.exe"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Gỡ cài đặt.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\PosHoloAI.exe"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTKEY}" "Publisher" "HOLO POS contributors"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\PosHoloAI.exe"
  WriteRegStr HKCU "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTKEY}"
  DeleteRegKey HKCU "Software\PosHoloAI"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Xóa luôn DỮ LIỆU bán hàng và các bản sao lưu trong $LOCALAPPDATA\PosHoloAI ?$\n$\nChọn Không để giữ lại (khuyến nghị nếu bạn sẽ cài lại)." IDNO keep
    RMDir /r "$LOCALAPPDATA\PosHoloAI"
  keep:
SectionEnd
