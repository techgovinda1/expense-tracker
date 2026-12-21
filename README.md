# Expense Tracker

Phase 8 includes Home, History, Add, Reports and Settings.
Home, History and Reports share a month filter. Use Change date to select a calendar day. The default is today or the first day of the selected month. Saving opens that transaction's month. Amounts use integer paisa. AsyncStorage saves each transaction locally before the form closes. Clearing app data or uninstalling deletes records. There is no cloud sync or encryption. Expo Go and the installed APK have separate storage.

Run npm.cmd ci once with internet access using the committed package-lock.json
to retain the resolved Expo and React versions. Run npm.cmd test for the calculation and storage tests.
Run npm.cmd start and scan the QR code with Expo Go on the same network.
The preview profile in eas.json targets an APK for a future build.




Tap a transaction in Home or History to edit it or confirm deletion. History supports category and note searches, income or expense filters and inclusive date ranges across months.

Home shows monthly balance (income minus expenses), savings rate (balance divided by income), and the difference from the previous recorded calendar month when both adjacent months contain entries. Reports shows six months ending in the selected month. Tap a column for its figures. The category chart follows the month selector and income/expense switch.

Settings > Manage categories lets you create, rename, recolor or delete income and expense categories. Rename changes all linked labels. Reassign transactions before deleting a category. At least one category per type must remain.


## Backups and exports
In Settings choose Save JSON backup for all months and category definitions, or Export transactions as CSV for spreadsheets. Choose a private writable subfolder outside the app. Both formats are unencrypted. CSV uses the selected currency and prefixes formula-like text with an apostrophe.

Choose JSON backup to validate a file and preview counts. Confirming replaces all transactions, categories, budgets and preferences, without merging. Reset restores default categories and clears all months. Neither operation modifies exported files. Save a JSON backup first. Keep enough free space for the old and new records during restore.


## Settings and budgets
Choose a display name, light or dark appearance, and currency, then tap Save settings. Currency changes the label globally without converting values. Each month has an independent expense limit. Save the amount before changing months. Clear the field and save to remove a limit. Tap the budget on Home to edit it.

JSON backups now include these preferences. Restoring a version 1 backup resets preferences to light mode, NPR, no name and no budgets.
