# Expense Tracker

Phase 6 includes Home, History, Add, Reports and Settings.
Home, History and Reports share a month filter. Use Change date to select a calendar day. The default is today or the first day of the selected month. Saving opens that transaction's month. Amounts use integer paisa. AsyncStorage saves each transaction locally before the form closes. Clearing app data or uninstalling deletes records. There is no cloud sync or encryption. Expo Go and the installed APK have separate storage.

Run npm.cmd ci once with internet access using the committed package-lock.json
to retain the resolved Expo and React versions. Run npm.cmd test for the calculation and storage tests.
Run npm.cmd start and scan the QR code with Expo Go on the same network.
The preview profile in eas.json targets an APK for a future build.




Tap a transaction in Home or History to edit it or confirm deletion. History supports category and note searches, income or expense filters and inclusive date ranges across months.

Home shows monthly balance (income minus expenses), savings rate (balance divided by income), and the difference from the previous recorded calendar month when both adjacent months contain entries. Reports shows six months ending in the selected month. Tap a column for its figures. The category chart follows the month selector and income/expense switch.

Settings > Manage categories lets you create, rename, recolor or delete income and expense categories. Rename changes all linked labels. Reassign transactions before deleting a category. At least one category per type must remain.
