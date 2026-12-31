# User guide

For the media team: how to add a stream destination and tell whether it is working. You do not need to know anything technical, and you never have to guess what a colour means. Whoever runs Key Vault for your team gives you access with your Google account.

![Key Vault showing an event's destinations in plain words: Live, Unstable, Problem and Not set up yet, each with what to try.](images/dashboard.webp)

## What you see

- **An event** is one occasion being streamed. The first page lists your events, each with how many destinations are live or in trouble; **← All events** brings you back to it. With only one event, you go straight into it.
- **Dates.** An admin names an event when creating it, and can give it dates, then or later (`⋯` beside the event's name → **Edit name and date**). The last day fills in to match the first; change it if the event runs several days. Events on now or coming are listed first, soonest at the top, then those without a date. Finished ones are under them, in a group of their own called **Over**. **A week after its last day an event is removed**: it goes to **Deleted events**, where an admin can bring it back for 30 days. Until then its card says when. An event without a date is never removed.
- **Inputs** (on the left) are the feeds of that event, such as English or Hindi. Click one to see only its destinations, or click **All**. A dot beside each says whether its signal is arriving, a red or amber number says how many of its destinations need attention, and a grey one how many are off (not started, not sending or not set up yet). No number means everything there is live, or it has no destinations.
- **Destinations** are the cards: every place an input goes live, such as a YouTube channel, a Facebook page or a TV channel. On each card, a dot before **Main** and before **Backup** says whether that stream is on: green is live, yellow is unstable, red is a problem, and grey is off or not started yet. Hover a dot for the words. A destination with no backup has no backup dot, and while bunryu is not reporting there are no dots.
- **Search** at the top finds a destination by name, input, platform or note. Paste a stream key into it to find who is using that key.
- **Copy all** beside the search box is a menu, not a button that copies: point at it (or tap it) and choose **Main** or **Backup**. It copies every destination in the list so the streaming team can paste them into bunryu in one go, the way bunryu copies all the outputs of a pipeline. It copies what you see: the chosen input, every input under **All**, or the search results. A destination with no backup is left out of the Backup copy. In bunryu, open the pipeline and click **Paste** above its outputs. To copy one destination, use the three dots on its card: they copy its name, its watch link, or the Main or Backup stream URL (as it is or ready for bunryu), and they also edit or delete it.
- **Dark or light.** Key Vault opens dark. The sun or moon button in the bar at the top switches to light (handy in a bright room) and back. It remembers your choice on that device.

## Add a destination

Click **Add destination**. A short form walks you through four steps.

![The Add a destination form: pick a platform, then follow the steps for finding its stream key.](images/add-destination.webp)

1. **Name this stream.** Choose the input it belongs to and give it a channel name you will recognise, such as "Sunrise TV". At the very end of the form, add the watch link and any notes (both optional), such as "new link sent by the channel today".
2. **Where are you streaming to?** Pick YouTube, Facebook, Instagram or VdoCipher. Use **Something else** for a channel that gave you an `rtmp://` address, and **SRT link** for a link that starts with `srt://`.
3. **Get your stream key.** Click **Where do I find this?** for a short guide to that platform, copy the key from the platform and click **Paste**. If you paste a whole address by mistake, Key Vault cuts it down to the key for you. If the key looks wrong, the form says what to fix before you can save.
4. **Backup** (optional). Facebook asks for a second key. YouTube sets its backup up by itself and Instagram has none, so those boxes stay out of your way.

Saving stores the destination for the streaming team, who set it up on their server. Until they do, the card says **Not set up yet**. Once they have, it shows whether the stream is live.

## Change or replace a link

During an event a channel often sends a new link. Open the three dots on the card, choose **Edit**, paste the new key and save. Then watch the card:

- **Not set up yet**, or the old status, means the streaming server does not have the new link yet. Tell the streaming team that the link has changed.
- Once the streaming team has put the new link on the server, the card shows its real state within a minute or two. That is how you know the update arrived.

The last line of the same menu says who last changed the destination and when.

## What the labels mean

The colour and the label come from the streaming server itself. Nobody sets them by hand.

| Label              | Colour | What it means                                              | What to do                                                           |
| ------------------ | ------ | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| **Live**           | Green  | The stream is reaching the destination.                    | Nothing.                                                             |
| **Unstable**       | Amber  | It is sending, but not smoothly.                           | Tell the streaming team if it keeps happening.                       |
| **Problem**        | Red    | Nothing is getting through.                                | Read the line on the card. It says what to check first.              |
| **Not sending**    | Indigo | The link is set up, but nothing is being sent right now.   | Nothing, unless the event has started. Then tell the streaming team. |
| **Not set up yet** | Grey   | The streaming server does not have this link.              | Tell the streaming team, unless they have not set it up yet.         |
| **Check input**    | Amber  | The link is running under a different input than its card. | Open the card and pick the input it belongs to.                      |

When the whole page shows no colours, the streaming server is simply off. It only runs during events, so that is normal and not a fault.

### When an input is not arriving

If a red card sits under a banner that says **Nothing is arriving on input "…"**, the platform is not the problem. No signal is coming in, so none of that input's destinations can be live. There is no need to contact the platforms or the channel: tell the streaming team.

### When a card is red

A red card says in plain words what is probably wrong. The usual ones:

- **The platform did not accept the stream key.** The key is wrong or has expired. Get a fresh one from the platform and edit the card.
- **Could not reach the platform.** Check the address and key you entered, and that the stream is started on the platform.
- **The SRT link was rejected.** Check the link, with its passphrase and stream id, with whoever gave it to you.

## Who can do what

| Role       | Can                                                                                                                                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Viewer** | See destinations and their status. Can be limited to one input.                                                                                                                                                                   |
| **Editor** | Add, edit and delete destinations, and give other people access. Can be limited to one input.                                                                                                                                     |
| **Admin**  | Everything, in every event: create, rename, date, delete and restore events, manage inputs, change or remove access, and add or remove other admins. Not given under **Share**: admins are listed once, in the **Admins** dialog. |
| **Owner**  | An admin named in the server's settings, so nobody can remove them in the app. Also opens the bunryu settings and reads bunryu's technical report.                                                                                |

If a button you expect is missing, you do not have that role for this event: ask an admin to change it under **Share**.

**Giving someone access.** Open the event, click **Share**, then **Add person**, and choose whether they are a viewer or an editor. Both can see the stream keys, so check the email before you save. An editor can only share what they can edit themselves: if you are limited to one input, that is the only one you can give. Only an admin can change or remove someone's access, so ask one if you added the wrong person.

Under each person's email, **Share** says who gave them access ("Added by …"). It stays the person who first added them, even if someone else changes their role later. If someone changes the email itself, they become the one who added that person. People added before Key Vault recorded this show no name.

### Admins

Admins see two extra buttons: **Admins** in the bar at the top (on a phone, in the account menu at the top right), and **History** beside the title of the **All events** page.

- **Admins** (shield) lists everyone who has every event. The owners named in the server's settings are listed first and marked **Fixed**: they cannot be removed here. Any admin can add other admins by email and remove the ones added here, but not themselves. **Share** also lists them, read only.
- **History** (clock) lists every change of the last 30 days in every event, newest first, grouped by day: who did it, when, and what. Choose **All events**, one event, **Deleted events** or **Admins** at the top. Several changes by one person in one event within ten minutes are folded into one line; open it to see each. Stream keys are never written out in the list.
  - **Deleted events** lists events deleted in the last 30 days, who deleted each, and how long is left. **Bring back event** returns it with its destinations, inputs and the people who had access. An event removed because it had ended comes back without its date, so give it a new one if it needs one. After 30 days it is removed for good, stream keys included.
  - Click a change in an event that still exists to open that event's version history. **History of this event** in the `⋯` menu beside an event's name opens the same view.

Admins also manage an event's inputs, in the list beside its destinations. On a computer, point at an input to rename or delete it, and drag it to change the order. On a phone or tablet, tap **Edit inputs** (the pen beside the inputs) and drag an input by the dots before its name.

#### Going back to an earlier version

The version history shows the event as it was right after a change you pick on the right, with every difference from now marked: destinations added since, deleted since (faded) and changed since, with the old and the current value side by side. Stream keys are dots until you press the eye. **Only show differences** hides the rest.

- **Restore this version** makes the whole event the way it was: its name, inputs and their order, and destinations. You are told what will change first. Other events are not touched.
- Who has access is not part of a version: History lists who gave or removed access, but a restore leaves people as they are now. If someone's access is limited to an input that the restore would remove, change their access first.
- A restore is one line in History. To undo it, open the version just before it and restore that.
- If something in the old version is no longer allowed (for example a platform that was removed), the restore is refused with the reasons and nothing is changed.
- History only starts when it was switched on: an event cannot be restored to a point before that, or before it was created. To bring back a single destination, copy it by hand from the version view.
- Only admins see History. Editors and viewers see nothing new.

## Keep it on your desktop or phone

Chrome and Edge can install Key Vault as an app with its own window and icon. See [Install Key Vault as an app](2-install-as-app.md).

## A safe habit

A stream key is like a password to your channel. Key Vault only shows keys to people with access to the event, and never sends one in a link. Do not paste a key into chat or email: add it here instead.
