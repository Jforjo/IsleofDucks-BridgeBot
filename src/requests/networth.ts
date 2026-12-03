import { ProfileNetworthCalculator } from "skyhelper-networth";
import getMuseum from "./museum.ts";
import getProfiles from "./profile.ts";
import getUsernameOrUUID from "./uuid.ts";

export async function getNPCPrices(): Promise<
    {
        success: true;
        items: Record<string, number>;
    } | {
        success: false;
        message: string;
    }
> {
    const res = await fetch("https://api.hypixel.net/v2/resources/skyblock/items");
    try {
        const data = await res.json();
        if (!data.success) {
            return {
                success: false,
                message: 'Failed to fetch NPC prices'
            };
        }
        const items: Record<string, number> = {};
        for (const item of data.items) {
            if (item.npc_sell_price) {
                // items[item.name.toUpperCase().replaceAll(' ', '_')] = item.npc_sell_price;
                items[item.id] = item.npc_sell_price;
            }
        }
        return {
            success: true,
            items
        };
    } catch (error) {
        console.log("Failed to parse getNPCPrices data", error);
        return {
            success: false,
            message: "Failed to fetch NPC prices data"
        }
    }
}

export default async function getNetworth(
    query: string
): Promise<
    {
        success: true;
        username: string;
        networth: number;
    } | {
        success: false;
        message: string;
        retryAfter?: number;
    }
> {
    const user = await getUsernameOrUUID(query);
    if (!user.success) return user;
    const uuid = user.uuid;

    const profiles = await getProfiles(uuid);
    if (!profiles.success) return profiles;
    const profile = profiles.profiles.find(p => p.selected);
    if (!profile || !profile.profile_id) {
        return {
            success: false,
            message: 'No selected profile found'
        };
    }
    const museum = await getMuseum(profile.profile_id);
    if (!museum.success) return museum;
    const profileData = profile.members[uuid];
    const museumData = museum.members[uuid];
    const bankBalance = profile.banking ? profile.banking.balance ?? 0 : 0;

    const networthManager = new ProfileNetworthCalculator(profileData, museumData, bankBalance);
    const networth = await networthManager.getNetworth({
        onlyNetworth: true,
    });

    return {
        success: true,
        username: user.name,
        networth: networth.networth
    };
}