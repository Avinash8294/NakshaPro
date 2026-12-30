# Naksha Pro
Private Android field prototype. The public folder includes the supplied Basantpur PDFs and Amour Block KMZ. Remove personal map files and update samples in files.js before sharing a build publicly.

## Measure
1. Import PDFs using Import maps. Use the file menu to rename a sheet with its district, village or number. The Android WebView stores imported files locally in IndexedDB.
2. Confirm each page's printed scale. For Basantpur-1 select 16 inches per mile. A resized scan needs calibration with two points and a known distance. Zoom to confirm plot numbers.
3. Select Units to add custom area or distance units in square meters or meters. Decimal means 1/100 acre.
4. Opening a PDF starts a new measurement. Tap to place a corner or use Add Point at the crosshair. The first point creates a named layer. New points, corrections and moves persist on the device. Finish later leaves it open. Tap the open entry in Layers to resume. Tap point 1 after at least three points to close and save automatically. Only closed layers count toward area. Select a closed plot and use Edit to insert a corner on an edge.
5. Split on the map. In Manual tap the starting edge, optionally add bends inside, then tap the ending edge. Equal, Area and Ratio use a common start and sweep in the drawing order. Enter the number of equal parts, comma-separated areas in the selected unit, or a ratio such as 1:2:3. Preview and save. A remaining area is assigned to a final part. If a straight cut would leave the polygon, try another point or Manual. The original stays hidden in Layers. The sum counts visible overlapping plots separately.

## Align and export
Use Align to pair two distant landmarks with satellite points. Tap Lat/Lon on the satellite step for exact coordinates. The slider changes sheet opacity. Tap a location and use Menu > Copy coords. GPS requests a single position. Satellite tiles require internet and send tile requests to Esri. Verify alignment against independent landmarks. Two points cannot correct local paper distortion. Check a known distance before relying on estimates.
 
Use Tools to export a referenced sheet with visible plots as KMZ. A .naksha backup includes a single original PDF and saved page data. Reimport it from the library. Keep separate copies of custom unit definitions and linked KMZ files. Clearing app storage or uninstalling removes local work. Bulk capacity depends on available WebView storage. Only import trusted maps. KMZ support covers common points, lines, rings and embedded ground images. Network links, advanced styles and full perspective warps are unsupported.

## Build
Use Node 22+, JDK 21, Android SDK 36, an updated Android System WebView and npm. In PowerShell run

    npm ci
    node geometry.test.js
    npm run build
    npx cap sync android
    cd android
    .\gradlew.bat assembleDebug

The debug APK is in android/app/build/outputs/apk/debug. The optional workspace.mjs browser smoke test needs Playwright and local Chrome. It blocks network tile requests and uses artificial test coordinates. Run it in a scratch copy since it writes screenshots and a test KMZ in the parent folder.
 
## Reference workflow evidence
REA inspected the three supplied base APK archives. Static package evidence included Map Over Pro's two-pin instructions, Bhu Meter's boundary-start and interior bend hints, and Plot Meter's split tool labels. No reference APK code or artwork is bundled. JADX was unavailable. No live comparison was performed.

## Version 1.1
Drag any corner on a drawing, in Edit, or on the currently selected saved plot. The zoom lens and edge readout follow the drag. Use Tools > Drag markers to change colour and size. A saved plot updates on release. Undo restores its previous outline. New open drawings auto-save. Edit on an already closed plot requires Save edits. Independent plots can be edited separately. For linked split parts, see version 1.3.

Android Back closes the current panel first, steps back through alignment or a split preview, and keeps open drawings when leaving the canvas. From a map it returns to the library. From the library Android backgrounds the app. Escape exercises the same navigation in the browser. Run node touch.mjs after the web build with Playwright and Chrome for a simulated touch test.

## Version 1.2
New measurements are open paths. Only the drawn length is counted. After placing three or more points, tap the marker labelled 1 to close the outline. A drag does not close it. Undo reopens it and Redo closes it again. Closing updates the saved layer. Previously saved plots open as closed shapes in Edit.

## Version 1.3
Tap any corner of the selected plot or add a new point. Drag the round four-arrow handle to move the active point without covering it. The point itself can still be dragged. When drawing an open plot, tapping the first marker closes it as before.

Save parts creates linked layers with separate measurements. Moving a shared corner updates every connected part, including hidden parts. Endpoints on straight outer edges slide along that edge. A free corner can change the outer shape. Use Edit to insert another shared point on a common edge. A shared point cannot be deleted individually. Undo in the map view reverses the whole saved change. The hidden original remains a separate snapshot. Earlier split layers are linked on opening when their default names and outlines still match the hidden original. A KMZ export contains ordinary polygons. Use the Naksha backup to retain links.
Run node linked.test.js and node workspace.mjs for geometry and touch tests.

## Version 1.4
Open the floating menu for map actions and the transparency slider. PDF view uses a 144 DPI PNG cached by page. Zooming reuses the same pixels. A first load still renders the PDF, and extreme zoom may show pixels. The original PDF remains intact. PDF view starts upright at the top right even for referenced sheets. Satellite view uses the saved rotation. Geographic coordinates and paper distances retain their independent transforms.

Every new plot gets a numbered name and is saved starting with its first point. Back and Finish later keep the path open. Menu > Layers > tap the open layer to continue. In KMZ a single point exports as a Point and open paths as LineStrings. Save a Naksha backup to retain editability and linked layers.

## Version 1.5
A PDF opens ready for measurement. No empty layer is saved. The first point creates the layer. Confirm the scale using the orange Check button before relying on the readings. The initial ratio is 1 to 3960 until changed or confirmed.

Undo, Add Point and Redo sit below the measurements. Add Point uses the center crosshair. When editing a closed plot the middle button saves edits. Drag the round menu button anywhere on the canvas, or drag the title of its open panel. Positions are remembered relative to the size of the screen. Dragging the button resets the open panel anchor.

Use the sliders icon in the bottom right to add or remove shortcuts. Tap them in your preferred order and swipe horizontally for more. Reset shortcuts & menu restores the default position and shortcuts. The handle stays below the active point. The map pans to make room after placing or moving a point near the bottom.
