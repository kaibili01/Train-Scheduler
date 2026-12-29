 // This is where all the data and global variables will 
 // live for the project


 // Initialize Firebase
 var config = {
    apiKey: "AIzaSyAJUYu3UXYBLT-VGZlRTqABjKC37qwNPGI",
    authDomain: "train-scheduler-ae466.firebaseapp.com",
    databaseURL: "https://train-scheduler-ae466.firebaseio.com",
    projectId: "train-scheduler-ae466",
    storageBucket: "train-scheduler-ae466.appspot.com",
    // storageBucket: "",
    messagingSenderId: "828140683131",
    appId: "1:828140683131:web:5cb6d47bf3fb03665887de"
  };
    firebase.initializeApp(config);
    
  // ============================================================
// FIREBASE APP CHECK INITIALIZATION
// ============================================================

// PURPOSE: Help protect Firebase resources from unauthorized
// clients and automated abuse.
// PROVIDER: Google Fraud Defense (reCAPTCHA Enterprise).
// CONTROL: Automatically refresh App Check tokens.
// NOTE: Initialize before accessing the Realtime Database.

var appCheck = firebase.appCheck();

appCheck.activate(
    new firebase.appCheck.ReCaptchaEnterpriseProvider(
        "6LfnSFQuAAAAAJpeBa3gQc4T0kUEGx4sKrdt5-Lz"
    ),
    true
);  
   

// ============================================================
// DATABASE INITIALIZATION
// ============================================================

// PURPOSE: Establish the Firebase Realtime Database reference.

var database = firebase.database();


// ============================================================
// APPLICATION VARIABLES
// ============================================================

// PURPOSE: Preserve compatibility with the existing MVC objects.

var trainNumber;
var trainLine;
var trainDestination;
var trainDeparture;
var nextTrain;
var minutesAway;
var trainFrequency;
var trainTiming;
var trainPlatform;
var currentTime = moment();


// ============================================================
// MODEL OBJECT
// ============================================================

var model = {

    // DATA: Local copy of Firebase train records.
    cachedTrains: [],

    // CONTROL: Prevent duplicate database listeners.
    listenerInitialized: false,


    // ========================================================
    // ADD NEW TRAIN
    // ========================================================

    // PURPOSE: Submit a new train record to Firebase.
    // BEHAVIOR: Return true on success or false on failure.
    // NOTE: The existing real-time listener updates the table.

    pushNewTrain: () => {

        return database.ref().push({

            trainDeparture: trainDeparture,
            trainDestination: trainDestination,
            trainFrequency: trainFrequency,
            trainLine: trainLine,
            trainNumber: trainNumber,
            trainPlatform: trainPlatform,

            dateAdded: firebase.database.ServerValue.TIMESTAMP

        }).then(function () {

            console.info("Train successfully added.");

            return true;

        }).catch(function (error) {

            console.error("Unable to add train:", error.code);

            return false;

        });

    },


    // ========================================================
    // INITIAL DATABASE CONNECTION
    // ========================================================

    // PURPOSE: Establish one persistent Firebase listener.
    // CONTROL: Ignore repeated listener initialization.
    // BEHAVIOR: Reuse cached records for scheduled refreshes.

    initialDatabasePull: () => {

        if (model.listenerInitialized) {

            model.renderCachedTrains();

            return;

        }

        model.listenerInitialized = true;

        database.ref().on("value", function (snapshot) {

            model.cachedTrains = [];

            // Retrieve each train record.
            snapshot.forEach(function (childSnapshot) {

                var train = childSnapshot.val();

                // Ignore records that are not data objects.
                if (train && typeof train === "object") {

                    model.cachedTrains.push(train);

                }

            });

            // Refresh the table after database changes.
            model.renderCachedTrains();

        }, function (errorObject) {

            model.listenerInitialized = false;

            console.error(
                "Database read error:",
                errorObject.code
            );

        });

    },


    // ========================================================
    // RENDER CACHED TRAIN RECORDS
    // ========================================================

    // PURPOSE: Recalculate and display existing train records.
    // BEHAVIOR: Does not establish additional Firebase listeners.
    // CONTEXT: Retains compatibility with controller and view.

    renderCachedTrains: () => {

        $('#train-schedule-body').empty();

        model.cachedTrains.forEach(function (train) {

            trainNumber = train.trainNumber;
            trainLine = train.trainLine;
            trainDestination = train.trainDestination;
            trainDeparture = train.trainDeparture;
            trainFrequency = train.trainFrequency;
            trainPlatform = train.trainPlatform;

            // Recalculate train arrival information.
            controller.nextArrival();
            controller.minutesAway();

            // Render the record safely through the view.
            view.updateTrainScheduleTable();

        });

    }

};
