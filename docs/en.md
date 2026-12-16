# EET SolMate

Balcony solar battery: charge level, solar production and injected power, through the EET cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **EET SolMate** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in the **serial number** of your SolMate and your **user password** (the one of the SolMate app). Press **Test the connection**, then save. The integration reads your SolMate through the EET cloud (internet access required, no local connection). Optional: the low battery threshold (default 20 %) and the refresh interval (default 5 minutes).

## Usage

Open the **Discovery** tab and add the **EET SolMate** device. It publishes the battery level (%), the solar production (W) and the power injected into the home (W), with history.

## Scenes and dashboards

**Triggers**: _Battery low_ (the level falls to the configured threshold, variable `battery`), _SolMate offline_ and _SolMate back online_.

**Actions**: _Refresh the SolMate_, _Set the maximum injection_ (0 to 800 W), _Set the minimum battery level_ (0 to 100 %), _Boost the injection_ (power and duration in minutes, 0 stops it).

**Widget**: _SolMate status_ shows battery, solar production, injected power, cloud status, the settings, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-eet-solmate/issues).
