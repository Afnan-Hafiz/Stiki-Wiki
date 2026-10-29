; Custom NSIS script for Stiki-Wiki installer
; Allows installing directly when a disk / root drive (e.g. C:\, D:\, G:\) is selected
; without requiring the user to manually create a new folder first.

!macro customHeader
  AllowRootDirInstall true
!macroend
