import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { ROUTES } from "@/constants/routes";
import { Spacing } from "@/constants/theme";
import { globalStyles } from "@/styles/theme";
import { AntDesign } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const C = {
    background: '#F7F5F0',
    surface: '#FFFFFF',
    primary: '#343A2D',
    accent: '#788269',
    accentSoft: '#E8EADF',
    text: '#292B26',
    secondary: '#77776D',
    border: '#E6E2D9',
};

type Category = 'Clothes' | 'Footwear' | 'Perfumes';

type Item = {
    id: string;
    name: string;
    category: Category;
    detail: string;
    color: string;
    icon: keyof typeof AntDesign.glyphMap;
};

const INITIAL_ITEMS: Item[] = [
    {
        id: '1',
        name: 'Oxford Shirt',
        category: 'Clothes',
        detail: 'Casual · Long sleeve',
        color: '#D8D0BF',
        icon: 'skin',
    },
    {
        id: '2',
        name: 'Everyday Sneakers',
        category: 'Footwear',
        detail: 'Casual · Everyday',
        color: '#D5D8D0',
        icon: 'shopping',
    },
    {
        id: '3',
        name: 'Signature Fragrance',
        category: 'Perfumes',
        detail: 'Fresh · Day wear',
        color: '#D9C9AD',
        icon: 'experiment',
    },
    {
        id: '4',
        name: 'Black T-shirt',
        category: 'Clothes',
        detail: 'Basics · Short sleeve',
        color: '#D3D0CA',
        icon: 'skin',
    },
];

const FILTERS = ['All', 'Clothes', 'Footwear', 'Perfumes'] as const;


export default function Wardrobe() {
    const [items, setItems] = useState(INITIAL_ITEMS);
    const [activeFilter, setActiveFilter] =
        useState<(typeof FILTERS)[number]>('All');
    const [search, setSearch] = useState('');
    const router = useRouter();

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            const matchesCategory =
                activeFilter === 'All' || item.category === activeFilter;
            const matchesSearch =
                item.name.toLowerCase().includes(search.toLowerCase()) ||
                item.category.toLowerCase().includes(search.toLowerCase());

            return matchesCategory && matchesSearch;
        });
    }, [items, activeFilter, search]);

    function renderItem({ item }: { item: Item }) {
        return (
            <View style={styles.itemCard}>
                <View style={[styles.itemVisual, { backgroundColor: item.color }]}>
                    <AntDesign
                        name={item.icon}
                        size={34}
                        color={C.primary}
                    />
                    <View style={styles.categoryTag}>
                        <Text style={styles.categoryTagText}>{item.category}</Text>
                    </View>
                </View>

                <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                    </Text>
                    <Text style={styles.itemDetail} numberOfLines={1}>
                        {item.detail}
                    </Text>
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${item.name}`}
                    onPress={() =>
                        setItems((current) =>
                            current.filter((entry) => entry.id !== item.id),
                        )
                    }
                    hitSlop={8}
                    style={styles.moreButton}
                >
                    <AntDesign name="delete" size={17} color={C.secondary} />
                </Pressable>
            </View>
        );
    }

    function addSampleItem() {
        // const newItem: Item = {
        //     id: String(Date.now()),
        //     name: 'New wardrobe item',
        //     category: 'Clothes',
        //     detail: 'New addition · Edit details later',
        //     color: '#E8EADF',
        //     icon: 'skin',
        // };

        // setItems((current) => [newItem, ...current]);
        // setActiveFilter('All');
        // setSearch('');

        router.push(ROUTES.ADD_WARDROBE_ITEM)
    }


    return (
        <SafeAreaView style={globalStyles.safeArea}>
            <ThemedView style={globalStyles.container}>
                <View style={styles.header}>
                    <ThemedText type="title" style={styles.title}>Wardrobe</ThemedText>
                </View>

                <FlatList
                    data={filteredItems}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    numColumns={2}
                    columnWrapperStyle={styles.gridRow}
                    contentContainerStyle={styles.gridContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <AntDesign name="inbox" size={36} color={C.accent} />
                            <Text style={styles.emptyTitle}>Nothing here yet</Text>
                            <Text style={styles.emptyDescription}>
                                Try another search or add something to your collection.
                            </Text>
                        </View>
                    }
                />
            </ThemedView>
            <Pressable
                onPress={addSampleItem}
                style={({ pressed }) => [
                    styles.addButton,
                    pressed && styles.addButtonPressed,
                ]}
            >
                <AntDesign name="plus" size={20} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Add item</Text>
            </Pressable>

        </SafeAreaView>
    )
}


const styles = StyleSheet.create({

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: Spacing.four,
    },
    eyebrow: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1.5,
        color: C.accent,
        marginBottom: 8,
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        color: C.text,
        letterSpacing: -0.8,
    },
    subtitle: {
        fontSize: 13,
        color: C.secondary,
        marginTop: 6,
    },
    headerIcon: {
        width: 46,
        height: 46,
        borderRadius: 15,
        backgroundColor: C.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchBox: {
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: C.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: C.border,
        paddingHorizontal: 15,
        gap: 10,
        marginBottom: 25,
    },
    searchInput: {
        flex: 1,
        color: C.text,
        fontSize: 14,
        paddingVertical: 0,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: C.text,
    },
    itemCount: {
        fontSize: 12,
        color: C.secondary,
    },
    filters: {
        gap: 8,
        paddingBottom: 20,
    },
    filterChip: {
        paddingHorizontal: 17,
        paddingVertical: 10,
        borderRadius: 30,
        backgroundColor: C.surface,
        borderWidth: 1,
        borderColor: C.border,
    },
    filterChipActive: {
        backgroundColor: C.primary,
        borderColor: C.primary,
    },
    filterText: {
        color: C.secondary,
        fontSize: 12,
        fontWeight: '600',
    },
    filterTextActive: {
        color: '#FFFFFF',
    },
    gridRow: {
        gap: 13,
    },
    gridContent: {
        paddingBottom: 100,
        gap: 13,
    },
    itemCard: {
        flex: 1,
        minWidth: 0,
        backgroundColor: C.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: C.border,
        overflow: 'hidden',
    },
    itemVisual: {
        height: 142,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    categoryTag: {
        position: 'absolute',
        top: 10,
        left: 10,
        backgroundColor: '#FFFFFFD9',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 7,
    },
    categoryTagText: {
        fontSize: 9,
        fontWeight: '700',
        color: C.primary,
    },
    itemInfo: {
        paddingHorizontal: 11,
        paddingTop: 12,
        paddingBottom: 14,
    },
    itemName: {
        fontSize: 13,
        fontWeight: '700',
        color: C.text,
    },
    itemDetail: {
        fontSize: 10,
        color: C.secondary,
        marginTop: 5,
    },
    moreButton: {
        position: 'absolute',
        right: 8,
        bottom: 10,
        padding: 5,
    },
    emptyState: {
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 55,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: C.text,
        marginTop: 16,
    },
    emptyDescription: {
        fontSize: 13,
        color: C.secondary,
        textAlign: 'center',
        lineHeight: 20,
        marginTop: 8,
    },
    addButton: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        left: 20,
        height: 52,
        borderRadius: 16,
        backgroundColor: C.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        elevation: 4,
    },
    addButtonPressed: {
        opacity: 0.85,
    },
    addButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
    },
});