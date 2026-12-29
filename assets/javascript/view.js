
// TRAIN SCHEDULER — VIEW
// PURPOSE: Manage the user interface and safely render train data.
// ARCHITECTURE: Model-View-Controller (MVC).


// ============================================================
// PAGE INITIALIZATION
// ============================================================

$(document).ready(function () {

    // Initialize form event handling.
    controller.captureFormFields();

    // Establish the database connection and retrieve records.
    model.initialDatabasePull();

    // NOTE: Existing refresh behavior temporarily retained.
    // This will be revised during the model refactor.
    setInterval(function () {
        model.initialDatabasePull();
    }, 60000);

    // Initialize and refresh the live clock.
    view.updateCurrentTime();

    setInterval(function () {
        view.updateCurrentTime();
    }, 1000);

});


// ============================================================
// VIEW OBJECT
// ============================================================

var view = {

    // PURPOSE: Safely render a train record in the schedule table.
    // SECURITY: Use text() instead of HTML string concatenation.
    // This prevents user-submitted HTML from being executed.

    updateTrainScheduleTable: () => {

        controller.convertFrequency();

        // Create a new table row.
        var row = $('<tr>');

        // Convert database values to plain text.
        var safeText = function (value) {
            return value == null ? '' : String(value);
        };

        // Populate the existing seven table columns.
        row.append(
            $('<th>').attr('scope', 'row')
                .text(safeText(trainNumber))
        );

        row.append(
            $('<td>').text(safeText(trainLine))
        );

        row.append(
            $('<td>').text(safeText(trainDestination))
        );

        row.append(
            $('<td>').text(safeText(nextTrain))
        );

        row.append(
            $('<td>').text(safeText(minutesAway))
        );

        row.append(
            $('<td>').text(safeText(trainFrequency))
        );

        row.append(
            $('<td>').text(safeText(trainPlatform))
        );

        // Append the completed row to the schedule table.
        $('#train-schedule-body').append(row);

    },


    // PURPOSE: Display the current local date and time.
    // BEHAVIOR: Refreshes once per second.

    updateCurrentTime: () => {

        $('.currentTime').text(
            moment().format("MMM Do YYYY, h:mm:ss a")
        );

    }

};
