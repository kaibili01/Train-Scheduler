
// TRAIN SCHEDULER — CONTROLLER
// PURPOSE: Connect the view and model, validate input,
// handle submissions and calculate train arrival times.
// ARCHITECTURE: Model-View-Controller (MVC).


// ============================================================
// CONTROLLER OBJECT
// ============================================================

let controller = {

    // CONTROL: Prevent overlapping form submissions.
    submissionPending: false,


    // ========================================================
    // CAPTURE AND VALIDATE FORM FIELDS
    // ========================================================

    captureFormFields: () => {

        $('#train-number').closest('form').on(
            "submit",
            async function (event) {

                event.preventDefault();

                var form = this;

                // Prevent duplicate submissions.
                if (controller.submissionPending) {
                    return;
                }

                // Apply the existing HTML form constraints.
                if (!form.checkValidity()) {

                    form.reportValidity();

                    return;

                }

                // Capture all form values.
                var entry = {

                    number: $('#train-number').val().trim(),
                    line: $('#train-line').val().trim(),
                    destination: $('#train-destination').val().trim(),
                    departure: $('#train-departure').val().trim(),
                    frequency: $('#train-frequency').val().trim(),
                    platform: $('#train-platform').val().trim()

                };

                // Validate the submitted record.
                var validationError =
                    controller.validateTrain(entry);

                if (validationError) {

                    alert(validationError);

                    return;

                }

                // Assign validated values to the model variables.
                trainNumber = entry.number;
                trainLine = entry.line;
                trainDestination = entry.destination;

                trainDeparture =
                    controller.normalizeDeparture(entry.departure);

                trainFrequency = entry.frequency;
                trainPlatform = entry.platform;

                // Temporarily disable form controls.
                controller.submissionPending = true;

                var controls = $(form).find(':input:enabled');

                controls.prop('disabled', true);

                try {

                    // Wait for Firebase to confirm the write.
                    var success = await model.pushNewTrain();

                    if (success) {

                        // Clear form only after successful submission.
                        form.reset();

                    } else {

                        alert(
                            "The train could not be added. " +
                            "Your entries have been retained."
                        );

                    }

                } catch (error) {

                    console.error(
                        "Submission error:",
                        error.message
                    );

                    alert("Unable to save the train record.");

                } finally {

                    // Restore form controls.
                    controls.prop('disabled', false);

                    controller.submissionPending = false;

                }

            }
        );

    },


    // ========================================================
    // INPUT VALIDATION
    // ========================================================

    // PURPOSE: Enforce the existing form requirements.
    // SECURITY: Firebase rules must also validate these values.

    validateTrain: (entry) => {

        if (
            !/^\d{1,3}$/.test(entry.number) ||
            Number(entry.number) < 1 ||
            Number(entry.number) > 999
        ) {
            return "Train number must be between 1 and 999.";
        }

        if (
            !entry.line ||
            entry.line.length > 20
        ) {
            return "Enter a train line of 1–20 characters.";
        }

        if (
            !entry.destination ||
            entry.destination.length > 20
        ) {
            return "Enter a destination of 1–20 characters.";
        }

        if (
            !/^\d{1,4}$/.test(entry.departure) ||
            !controller.normalizeDeparture(entry.departure)
        ) {
            return "Enter a valid 24-hour departure time, such as 0800.";
        }

        if (
            !/^\d{1,3}$/.test(entry.frequency) ||
            Number(entry.frequency) < 10 ||
            Number(entry.frequency) > 720
        ) {
            return "Frequency must be between 10 and 720 minutes.";
        }

        if (
            !entry.platform ||
            entry.platform.length > 2
        ) {
            return "Enter a platform of 1–2 characters.";
        }

        return null;

    },


    // ========================================================
    // DEPARTURE TIME NORMALIZATION
    // ========================================================

    // PURPOSE: Convert departure times into four-digit HHmm.
    // CONTEXT: Also supports existing HH:mm database values.

    normalizeDeparture: (value) => {

        var raw = String(value == null ? "" : value).trim();

        if (/^\d{1,2}:\d{2}$/.test(raw)) {

            raw = raw.replace(":", "");

        }

        if (!/^\d{1,4}$/.test(raw)) {

            return null;

        }

        var time = ("0000" + raw).slice(-4);

        var hours = Number(time.substring(0, 2));
        var minutes = Number(time.substring(2, 4));

        if (hours > 23 || minutes > 59) {

            return null;

        }

        return time;

    },


    // ========================================================
    // TRAIN ARRIVAL CALCULATIONS
    // ========================================================

    // PURPOSE: Calculate arrival time and waiting duration.
    // BEHAVIOR: Treat first departure as a recurring daily time.

    calculateArrival: () => {

        var departure =
            controller.normalizeDeparture(trainDeparture);

        var frequency = Number(trainFrequency);

        // Protect against invalid historical database records.
        if (
            !departure ||
            !Number.isInteger(frequency) ||
            frequency <= 0 ||
            frequency > 1440
        ) {

            return null;

        }

        var now = moment().startOf('minute');

        var firstDeparture = now.clone()
            .startOf('day')
            .hour(Number(departure.substring(0, 2)))
            .minute(Number(departure.substring(2, 4)));

        var arrival = firstDeparture.clone();

        if (now.isAfter(firstDeparture)) {

            var elapsed = now.diff(firstDeparture, 'minutes');

            var intervals = Math.ceil(elapsed / frequency);

            arrival.add(intervals * frequency, 'minutes');

            // Begin the next day's schedule after midnight.
            if (!arrival.isSame(now, 'day')) {

                arrival = firstDeparture.clone().add(1, 'day');

            }

        }

        return {

            arrival: arrival,

            waitingMinutes: arrival.diff(now, 'minutes')

        };

    },


    // Calculate the next arrival and minutes remaining.

    nextArrival: () => {

        var result = controller.calculateArrival();

        if (!result) {

            nextTrain = "—";
            minutesAway = "—";

            return;

        }

        nextTrain = result.arrival.format('h:mm A');

        minutesAway =
            controller.formatDuration(result.waitingMinutes);

    },


    // Preserve compatibility with the existing model.

    minutesAway: () => {

        return minutesAway;

    },


    // ========================================================
    // DURATION FORMATTING
    // ========================================================

    // PURPOSE: Convert a duration in minutes into HH:mm.

    formatDuration: (value) => {

        var minutes = Number(value);

        if (
            !Number.isInteger(minutes) ||
            minutes < 0
        ) {

            return "—";

        }

        var hours = Math.floor(minutes / 60);
        var remainder = minutes % 60;

        return String(hours).padStart(2, '0') +
            ":" +
            String(remainder).padStart(2, '0');

    },


    // Format train frequency for the existing table layout.

    convertFrequency: () => {

        trainFrequency =
            controller.formatDuration(trainFrequency);

    }

};
